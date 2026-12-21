package com.akillicami.camitv

import android.content.Context
import android.os.Handler
import android.util.Base64
import android.os.Looper
import android.webkit.WebView
import fi.iki.elonen.NanoHTTPD
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.net.URLConnection

class SettingsServer(
    private val context: Context,
    private val webView: WebView,
    port: Int = 8090
) : NanoHTTPD(port) {

    private val prefs = context.getSharedPreferences("cami_tv_prefs", Context.MODE_PRIVATE)

    companion object {
        private const val BG_IMAGE_FILE = "bg_image.jpg"
        private const val LOGO_IMAGE_FILE = "cami_logo.png"
        private const val MAX_UPLOAD_BYTES = 35 * 1024 * 1024
    }

    override fun serve(session: IHTTPSession): Response {
        val uri = session.uri
        val method = session.method

        // ─── API: PIN Doğrulama ──────────────────────────────────
        if (method == Method.POST && uri == "/api/verify-pin") {
            val map = HashMap<String, String>()
            session.parseBody(map)
            val body = map["postData"] ?: return newFixedLengthResponse(Response.Status.BAD_REQUEST, MIME_PLAINTEXT, "No body")
            val json = JSONObject(body)
            val enteredPin = json.optString("pin", "")
            val savedPin = prefs.getString("settings_pin", "123456") ?: "123456"
            return if (enteredPin == savedPin) {
                addCorsHeaders(newFixedLengthResponse(Response.Status.OK, "application/json", "{\"ok\":true}"))
            } else {
                addCorsHeaders(newFixedLengthResponse(Response.Status.UNAUTHORIZED, "application/json", "{\"ok\":false}"))
            }
        }

        // ─── API: PIN Değiştir ──────────────────────────────────
        if (method == Method.POST && uri == "/api/change-pin") {
            val map = HashMap<String, String>()
            session.parseBody(map)
            val body = map["postData"] ?: return newFixedLengthResponse(Response.Status.BAD_REQUEST, MIME_PLAINTEXT, "No body")
            val json = JSONObject(body)
            val currentPin = json.optString("currentPin", "")
            val newPin = json.optString("newPin", "")
            val savedPin = prefs.getString("settings_pin", "123456") ?: "123456"
            if (currentPin != savedPin) {
                return addCorsHeaders(newFixedLengthResponse(Response.Status.UNAUTHORIZED, "application/json", "{\"ok\":false,\"error\":\"Mevcut PIN yanlış\"}"))
            }
            if (newPin.length < 4 || newPin.length > 8 || !newPin.all { it.isDigit() }) {
                return addCorsHeaders(newFixedLengthResponse(Response.Status.BAD_REQUEST, "application/json", "{\"ok\":false,\"error\":\"PIN 4-8 rakamdan oluşmalıdır\"}"))
            }
            prefs.edit().putString("settings_pin", newPin).apply()
            return addCorsHeaders(newFixedLengthResponse(Response.Status.OK, "application/json", "{\"ok\":true}"))
        }

        // ─── API: Arkaplan resmini sun (telefon önizleme için) ──────
        if (method == Method.GET && uri == "/api/bg-image") {
            return serveStoredImage(File(context.filesDir, BG_IMAGE_FILE), "image/jpeg")
        }

        // ─── API: Özel cami logosunu sun (telefon önizleme için) ───
        if (method == Method.GET && uri == "/api/logo-image") {
            return serveStoredImage(File(context.filesDir, LOGO_IMAGE_FILE), "image/png")
        }

        // ─── API: Afiş görselini sun (telefon önizleme için) ──────
        if (method == Method.GET && uri.startsWith("/api/poster/")) {
            val fileName = uri.removePrefix("/api/poster/").substringBefore("?")
            val posterFile = PosterHelper.getPosterFile(context, fileName)
            if (posterFile != null) {
                return serveStoredImage(posterFile, "image/jpeg")
            }
            return newFixedLengthResponse(Response.Status.NOT_FOUND, MIME_PLAINTEXT, "Poster not found")
        }

        // ─── API: Afiş yükle (Resim veya PDF) ───────────────────
        if (method == Method.POST && uri == "/api/posters/upload") {
            try {
                val contentLength = session.headers["content-length"]?.toIntOrNull() ?: 0
                if (contentLength <= 0 || contentLength > MAX_UPLOAD_BYTES) {
                    return addCorsHeaders(
                        newFixedLengthResponse(
                            Response.Status.BAD_REQUEST,
                            "application/json",
                            "{\"ok\":false,\"error\":\"Dosya boyutu geçersiz (maks 35 MB)\"}"
                        )
                    )
                }

                val buffer = ByteArray(contentLength)
                var totalRead = 0
                val input = session.inputStream
                while (totalRead < contentLength) {
                    val read = input.read(buffer, totalRead, contentLength - totalRead)
                    if (read == -1) break
                    totalRead += read
                }

                val rawBytes = if (totalRead == contentLength) buffer else buffer.copyOf(totalRead)
                val fileName = session.parms["name"] ?: "afis"
                val mimeType = session.parms["mime"] ?: (session.headers["content-type"] ?: "")
                val allPages = session.parms["allPages"] != "0"

                val items = PosterHelper.savePosterFromBytes(context, rawBytes, mimeType, fileName, allPages)
                val resp = JSONObject().apply {
                    put("ok", true)
                    put("items", items)
                }
                return addCorsHeaders(newFixedLengthResponse(Response.Status.OK, "application/json", resp.toString()))
            } catch (e: Exception) {
                val err = JSONObject().apply {
                    put("ok", false)
                    put("error", e.message ?: "Yükleme hatası")
                }
                return addCorsHeaders(newFixedLengthResponse(Response.Status.INTERNAL_ERROR, "application/json", err.toString()))
            }
        }

        // ─── API: Afiş dosyasını sil ────────────────────────────
        if (method == Method.POST && uri == "/api/posters/delete") {
            try {
                val map = HashMap<String, String>()
                session.parseBody(map)
                val body = map["postData"] ?: "{}"
                val fileName = JSONObject(body).optString("fileName", "")
                PosterHelper.deletePosterFile(context, fileName)
                return addCorsHeaders(newFixedLengthResponse(Response.Status.OK, "application/json", "{\"ok\":true}"))
            } catch (e: Exception) {
                return addCorsHeaders(newFixedLengthResponse(Response.Status.INTERNAL_ERROR, "application/json", "{\"ok\":false}"))
            }
        }

        // ─── API: Ayarları Kaydet ve TV'ye Yansıt ──────────────────
        if (method == Method.POST && uri == "/api/save") {
            try {
                val map = HashMap<String, String>()
                session.parseBody(map)
                val postData = map["postData"] ?: return newFixedLengthResponse(Response.Status.BAD_REQUEST, MIME_PLAINTEXT, "No body")

                // Arkaplan resmini ve logoyu dosyaya çıkar; afiş yollarını normalize et
                val cleanedSettings = extractAndSaveMediaForTv(postData)

                // Ayarları SharedPreferences içine yedekle (resim olmadan, küçük boyut)
                prefs.edit().putString("settings", cleanedSettings).apply()

                // autoBoot değerini CamiTvPrefs'e senkronize et (BootReceiver bunu okur)
                try {
                    val json = JSONObject(cleanedSettings)
                    if (json.has("autoBoot")) {
                        val bootPrefs = context.getSharedPreferences("CamiTvPrefs", Context.MODE_PRIVATE)
                        bootPrefs.edit().putBoolean("auto_boot", json.getBoolean("autoBoot")).apply()
                    }
                } catch (_: Exception) { /* JSON parse hatası — yoksay */ }

                // WebView'a "LocalStorage güncelle ve Verileri İndirmek İçin Yeniden Başlat" komutu yolla
                // Artık resim dosyada olduğu için JSON küçük, evaluateJavascript sorunsuz çalışır
                Handler(Looper.getMainLooper()).post {
                    val b64 = Base64.encodeToString(cleanedSettings.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
                    val script = "localStorage.setItem('cami_tv_settings', new TextDecoder().decode(Uint8Array.from(atob('$b64'), c=>c.charCodeAt(0)))); localStorage.setItem('force_download_flag', '1'); location.href='index.html';"
                    webView.evaluateJavascript(script, null)
                }

                return newFixedLengthResponse(Response.Status.OK, "application/json", "{\"status\":\"ok\"}")
            } catch (e: Exception) {
                return newFixedLengthResponse(Response.Status.INTERNAL_ERROR, MIME_PLAINTEXT, "Error: ${e.message}")
            }
        }

        // ─── API: Tüm Ayarları ve TV'yi Sıfırla ──────────────────
        if (method == Method.POST && uri == "/api/reset") {
            try {
                // SharedPreferences temizle
                prefs.edit().clear().apply()

                // Arkaplan, özel logo ve afiş dosyalarını sil
                val bgFile = File(context.filesDir, BG_IMAGE_FILE)
                if (bgFile.exists()) bgFile.delete()
                val logoFile = File(context.filesDir, LOGO_IMAGE_FILE)
                if (logoFile.exists()) logoFile.delete()
                PosterHelper.clearAllPosters(context)

                // WebView tarafında local storage sil ve yenile
                Handler(Looper.getMainLooper()).post {
                    val script = "localStorage.clear(); const req = indexedDB.deleteDatabase('cami_tv_db'); req.onsuccess = () => { location.href='index.html'; }; req.onerror = () => { location.href='index.html'; };"
                    webView.evaluateJavascript(script, null)
                }

                return newFixedLengthResponse(Response.Status.OK, "application/json", "{\"status\":\"ok\"}")
            } catch (e: Exception) {
                return newFixedLengthResponse(Response.Status.INTERNAL_ERROR, MIME_PLAINTEXT, "Error: ${e.message}")
            }
        }

        // ─── WEB ASSETS: Statik Dosyaları Sun (settings.html, css, js) ─────────
        try {
            var assetPath = "web$uri"
            
            // Eğer root dizinisten (veya doğrudan settings.html isteniyorsa) HTML'i okuyup içine ayarları basacağız
            if (uri == "/" || uri == "/settings.html") {
                assetPath = "web/settings.html"
                val htmlStream = context.assets.open(assetPath)
                var htmlContent = htmlStream.bufferedReader().readText()

                // Kayıtlı ayarları SharedPreferences'dan çek (yoksa boş JSON)
                val currentSettings = prefs.getString("settings", "{}") ?: "{}"

                // Telefon için: dosya yollarını HTTP URL'ye çevir (telefon file:// erişemez)
                val phoneSettings = prepareSettingsForPhone(currentSettings)

                val b64Settings = Base64.encodeToString(phoneSettings.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
                val isDefaultPin = (prefs.getString("settings_pin", "123456") == "123456")

                // HTML'in <head> etiketinin hemen altına telefonun localStorage'ına TV ayarlarını kopyalayan betik enjekte et
                val scriptInject = """
                    <script>
                        window.IS_DEFAULT_PIN = $isDefaultPin;
                        localStorage.setItem('cami_tv_settings', new TextDecoder().decode(Uint8Array.from(atob('$b64Settings'), c=>c.charCodeAt(0))));
                    </script>
                """.trimIndent()

                htmlContent = htmlContent.replaceFirst("<head>", "<head>\n$scriptInject")

                return newFixedLengthResponse(Response.Status.OK, "text/html", htmlContent)
            }

            // Diğer dosyalar (.js, .css, .json, .png vb.)
            val stream: InputStream = context.assets.open(assetPath)
            val mimeType = determineMimeType(uri)
            return newChunkedResponse(Response.Status.OK, mimeType, stream)

        } catch (e: Exception) {
            // Dosya bulunamadı
            return newFixedLengthResponse(Response.Status.NOT_FOUND, MIME_PLAINTEXT, "404 Not Found")
        }
    }

    private fun serveStoredImage(file: File, mimeType: String): Response {
        if (file.exists()) {
            val response = newChunkedResponse(Response.Status.OK, mimeType, file.inputStream())
            response.addHeader("Cache-Control", "no-cache")
            return response
        }
        return newFixedLengthResponse(Response.Status.NOT_FOUND, MIME_PLAINTEXT, "No image")
    }

    /**
     * Telefondan gelen ayarlar JSON'ındaki base64 medya alanlarını dosyaya kaydeder
     * ve telefon URL'lerini TV yerel dosya yollarına dönüştürür.
     */
    private fun extractAndSaveMediaForTv(settingsJson: String): String {
        try {
            val json = JSONObject(settingsJson)
            extractSingleImageField(json, "arkaplanResim", File(context.filesDir, BG_IMAGE_FILE), "/api/bg-image")
            extractSingleImageField(json, "camiLogo", File(context.filesDir, LOGO_IMAGE_FILE), "/api/logo-image")

            // Afiş yollarını (/api/poster/<fileName> -> yerel mutlak dosya yolu) normalize et
            if (json.has("afisler")) {
                val arr = json.optJSONArray("afisler")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val item = arr.optJSONObject(i) ?: continue
                        val fileName = item.optString("fileName", "")
                        val resim = item.optString("resim", "")
                        if (resim.contains("/api/poster/") && fileName.isNotEmpty()) {
                            val resolved = PosterHelper.getPosterFile(context, fileName)
                            item.put("resim", resolved?.absolutePath ?: "")
                        }
                    }
                }
            }

            return json.toString()
        } catch (e: Exception) {
            return settingsJson
        }
    }

    private fun extractSingleImageField(json: JSONObject, key: String, file: File, apiPrefix: String) {
        if (!json.has(key)) return
        val data = json.optString(key, "")
        when {
            data.startsWith("data:image") && data.length > 100 -> {
                val base64Part = data.substringAfter(",")
                val bytes = Base64.decode(base64Part, Base64.DEFAULT)
                file.writeBytes(bytes)
                json.put(key, file.absolutePath)
            }
            data.contains(apiPrefix) -> {
                json.put(key, if (file.exists()) file.absolutePath else "")
            }
            data.isEmpty() -> {
                if (file.exists()) file.delete()
            }
        }
    }

    /**
     * Telefon tarayıcısı için ayarları hazırlar.
     * Dosya yollarını HTTP URL'lere çevirir (telefon file:// erişemez).
     */
    private fun prepareSettingsForPhone(settingsJson: String): String {
        try {
            val json = JSONObject(settingsJson)
            val bgFile = File(context.filesDir, BG_IMAGE_FILE)
            val logoFile = File(context.filesDir, LOGO_IMAGE_FILE)

            if (json.optString("arkaplanResim") == bgFile.absolutePath && bgFile.exists()) {
                json.put("arkaplanResim", "/api/bg-image?t=${bgFile.lastModified()}")
            }
            if (json.optString("camiLogo") == logoFile.absolutePath && logoFile.exists()) {
                json.put("camiLogo", "/api/logo-image?t=${logoFile.lastModified()}")
            }

            if (json.has("afisler")) {
                val arr = json.optJSONArray("afisler")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val item = arr.optJSONObject(i) ?: continue
                        val fileName = item.optString("fileName", "")
                        if (fileName.isNotEmpty() && PosterHelper.getPosterFile(context, fileName) != null) {
                            item.put("resim", "/api/poster/$fileName")
                        }
                    }
                }
            }

            return json.toString()
        } catch (e: Exception) {
            return settingsJson
        }
    }

    private fun determineMimeType(uri: String): String {
        return when {
            uri.endsWith(".js") -> "application/javascript"
            uri.endsWith(".css") -> "text/css"
            uri.endsWith(".json") -> "application/json"
            uri.endsWith(".png") -> "image/png"
            uri.endsWith(".jpg") || uri.endsWith(".jpeg") -> "image/jpeg"
            uri.endsWith(".svg") -> "image/svg+xml"
            uri.endsWith(".woff2") -> "font/woff2"
            uri.endsWith(".html") -> "text/html"
            else -> URLConnection.guessContentTypeFromName(uri) ?: "application/octet-stream"
        }
    }

    private fun addCorsHeaders(response: Response): Response {
        response.addHeader("Access-Control-Allow-Origin", "*")
        response.addHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        response.addHeader("Access-Control-Allow-Headers", "Content-Type")
        return response
    }
}
