package com.akillicami.camitv

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.media.ExifInterface
import android.os.ParcelFileDescriptor
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream

/**
 * Diyanet afişlerini (Resim veya PDF) TV çözünürlüğüne optimize ederek
 * çevrimdışı yerel klasörde (filesDir/posters) saklar.
 */
object PosterHelper {

    private const val POSTERS_DIR = "posters"
    private const val MAX_PDF_DIM = 1600
    private const val MAX_IMG_DIM = 1920
    private const val MAX_PDF_PAGES = 10

    fun getPostersDir(context: Context): File {
        return File(context.filesDir, POSTERS_DIR).apply {
            if (!exists()) mkdirs()
        }
    }

    fun getPosterFile(context: Context, fileName: String?): File? {
        if (fileName.isNullOrBlank()) return null
        val safeName = File(fileName).name
        if (safeName.isBlank() || safeName.contains("..")) return null
        val dir = getPostersDir(context)
        val target = File(dir, safeName)
        return if (target.canonicalPath.startsWith(dir.canonicalPath) && target.exists()) {
            target
        } else {
            null
        }
    }

    fun deletePosterFile(context: Context, fileName: String?) {
        getPosterFile(context, fileName)?.delete()
    }

    fun clearAllPosters(context: Context) {
        getPostersDir(context).listFiles()?.forEach { it.delete() }
    }

    fun savePosterFromBytes(
        context: Context,
        bytes: ByteArray,
        mimeType: String,
        originalName: String,
        allPages: Boolean
    ): JSONArray {
        val isPdf = isPdfPayload(bytes, mimeType, originalName)
        return if (isPdf) {
            savePdfPages(context, bytes, allPages)
        } else {
            saveSingleImage(context, bytes)
        }
    }

    private fun isPdfPayload(bytes: ByteArray, mimeType: String, fileName: String): Boolean {
        if (mimeType.contains("pdf", ignoreCase = true) || fileName.endsWith(".pdf", ignoreCase = true)) {
            return true
        }
        return bytes.size >= 4 &&
            bytes[0] == '%'.code.toByte() &&
            bytes[1] == 'P'.code.toByte() &&
            bytes[2] == 'D'.code.toByte() &&
            bytes[3] == 'F'.code.toByte()
    }

    private fun savePdfPages(context: Context, bytes: ByteArray, allPages: Boolean): JSONArray {
        val results = JSONArray()
        val tempPdf = File.createTempFile("poster_in_", ".pdf", context.cacheDir)
        var pfd: ParcelFileDescriptor? = null
        var renderer: PdfRenderer? = null

        try {
            FileOutputStream(tempPdf).use { it.write(bytes) }
            pfd = ParcelFileDescriptor.open(tempPdf, ParcelFileDescriptor.MODE_READ_ONLY)
            renderer = PdfRenderer(pfd)

            val totalPages = renderer.pageCount
            val count = if (allPages) minOf(totalPages, MAX_PDF_PAGES) else minOf(totalPages, 1)
            val stamp = System.currentTimeMillis()
            val dir = getPostersDir(context)

            for (i in 0 until count) {
                val page = renderer.openPage(i)
                try {
                    val scale = minOf(
                        MAX_PDF_DIM.toFloat() / maxOf(page.width, 1),
                        MAX_PDF_DIM.toFloat() / maxOf(page.height, 1)
                    )
                    val targetW = maxOf((page.width * scale).toInt(), 1)
                    val targetH = maxOf((page.height * scale).toInt(), 1)

                    val bmp = Bitmap.createBitmap(targetW, targetH, Bitmap.Config.ARGB_8888)
                    try {
                        // PDF arka planı şeffaf olabileceği için beyaz zeminle doldur
                        val canvas = Canvas(bmp)
                        canvas.drawColor(Color.WHITE)
                        page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)

                        val outName = "poster_${stamp}_p${i + 1}.jpg"
                        val outFile = File(dir, outName)
                        FileOutputStream(outFile).use { fos ->
                            bmp.compress(Bitmap.CompressFormat.JPEG, 88, fos)
                        }

                        results.put(JSONObject().apply {
                            put("fileName", outName)
                            put("path", outFile.absolutePath)
                            put("page", i + 1)
                            put("totalPages", totalPages)
                        })
                    } finally {
                        bmp.recycle()
                    }
                } finally {
                    page.close()
                }
            }
        } finally {
            try { renderer?.close() } catch (_: Exception) {}
            try { pfd?.close() } catch (_: Exception) {}
            tempPdf.delete()
        }

        return results
    }

    private fun saveSingleImage(context: Context, bytes: ByteArray): JSONArray {
        val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, boundsOpts)
        if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) {
            throw IllegalArgumentException("Geçersiz görsel dosyası")
        }

        var sampleSize = 1
        while (boundsOpts.outWidth / sampleSize > MAX_IMG_DIM * 2 ||
            boundsOpts.outHeight / sampleSize > MAX_IMG_DIM * 2
        ) {
            sampleSize *= 2
        }

        val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
        var bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, decodeOpts)
            ?: throw IllegalArgumentException("Görsel çözümlenemedi")

        try {
            // EXIF yönlendirmesini düzelt (telefondan dikey çekilen/gönderilen afişler için)
            val rotation = readExifRotation(bytes)
            if (rotation != 0f) {
                val matrix = Matrix().apply { postRotate(rotation) }
                val rotated = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, matrix, true)
                if (rotated !== bmp) {
                    bmp.recycle()
                    bmp = rotated
                }
            }

            // Maksimum kenar boyutunu sınırla
            val maxSide = maxOf(bmp.width, bmp.height)
            if (maxSide > MAX_IMG_DIM) {
                val ratio = MAX_IMG_DIM.toFloat() / maxSide
                val scaledW = maxOf((bmp.width * ratio).toInt(), 1)
                val scaledH = maxOf((bmp.height * ratio).toInt(), 1)
                val scaled = Bitmap.createScaledBitmap(bmp, scaledW, scaledH, true)
                if (scaled !== bmp) {
                    bmp.recycle()
                    bmp = scaled
                }
            }

            val outName = "poster_${System.currentTimeMillis()}.jpg"
            val outFile = File(getPostersDir(context), outName)
            FileOutputStream(outFile).use { fos ->
                bmp.compress(Bitmap.CompressFormat.JPEG, 88, fos)
            }

            return JSONArray().apply {
                put(JSONObject().apply {
                    put("fileName", outName)
                    put("path", outFile.absolutePath)
                    put("page", 1)
                    put("totalPages", 1)
                })
            }
        } finally {
            bmp.recycle()
        }
    }

    private fun readExifRotation(bytes: ByteArray): Float {
        return try {
            val exif = ExifInterface(ByteArrayInputStream(bytes))
            when (exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                else -> 0f
            }
        } catch (_: Exception) {
            0f
        }
    }
}
