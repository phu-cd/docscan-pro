package vn.docscan.pro;

import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Mở hộp thoại in của Android cho một file PDF.
 * Hộp thoại này dùng mọi dịch vụ in có trên máy: máy in Wi-Fi/mạng nội bộ (Mopria, dịch vụ in mặc định,
 * thêm máy in theo địa chỉ IP), plugin của HP/Canon/Epson/Brother, Wi-Fi Direct, và "Lưu dưới dạng PDF".
 */
@CapacitorPlugin(name = "Printer")
public class PrinterPlugin extends Plugin {

    @PluginMethod
    public void printPdf(PluginCall call) {
        String uri = call.getString("uri");
        String name = call.getString("name", "DocScan");
        if (uri == null) { call.reject("Thiếu file để in"); return; }
        File file = new File(Uri.parse(uri).getPath());
        if (!file.exists()) { call.reject("Không tìm thấy file để in"); return; }

        getActivity().runOnUiThread(() -> {
            try {
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                pm.print(name, new PrintDocumentAdapter() {
                    @Override
                    public void onLayout(PrintAttributes oldAttr, PrintAttributes newAttr, CancellationSignal cancel,
                                         LayoutResultCallback cb, Bundle extras) {
                        if (cancel.isCanceled()) { cb.onLayoutCancelled(); return; }
                        cb.onLayoutFinished(new PrintDocumentInfo.Builder(name + ".pdf")
                                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true);
                    }

                    @Override
                    public void onWrite(PageRange[] pages, ParcelFileDescriptor dest, CancellationSignal cancel,
                                        WriteResultCallback cb) {
                        try (InputStream in = new FileInputStream(file);
                             OutputStream out = new FileOutputStream(dest.getFileDescriptor())) {
                            byte[] buf = new byte[16384];
                            int n;
                            while ((n = in.read(buf)) > 0) {
                                if (cancel.isCanceled()) { cb.onWriteCancelled(); return; }
                                out.write(buf, 0, n);
                            }
                            cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
                        } catch (Exception e) {
                            cb.onWriteFailed(e.getMessage());
                        }
                    }
                }, null);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }
}
