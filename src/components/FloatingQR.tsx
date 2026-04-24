import { useState } from "react";
import { QrCode, X } from "lucide-react";
import qrImage from "@/assets/qr-code.jpeg";

const FloatingQR = () => {
  const [showQR, setShowQR] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowQR(true)}
        className="fixed bottom-20 left-4 z-40 h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-110 transition-transform"
        aria-label="QR Code"
      >
        <QrCode className="h-6 w-6" />
      </button>

      {showQR && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowQR(false)}>
          <div className="relative rounded-2xl bg-card border border-border p-8 shadow-2xl max-w-xs w-full mx-4 text-center" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowQR(false)} className="absolute top-3 left-3 p-1 rounded-full hover:bg-secondary text-muted-foreground">
              <X className="h-5 w-5" />
            </button>
            <QrCode className="h-10 w-10 mx-auto text-primary mb-3" />
            <h3 className="font-display font-bold text-foreground text-lg mb-1">رمز الدخول المباشر</h3>
            <p className="text-sm text-muted-foreground mb-5">امسح هذا الرمز بهاتفك للدخول مباشرة إلى الموقع</p>
            <div className="bg-white rounded-xl p-4 inline-block">
              <img src={qrImage} alt="QR Code" className="w-44 h-44 object-contain" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingQR;
