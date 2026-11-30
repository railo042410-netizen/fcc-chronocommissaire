import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { QrCode, Download, Copy, Check, Share2, Smartphone, ExternalLink, X } from 'lucide-react';

interface BulletinQRCodeProps {
  stageNumber: number;
  stageName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const BulletinQRCodeModal: React.FC<BulletinQRCodeProps> = ({
  stageNumber,
  stageName,
  isOpen,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Generate current bulletin shareable URL
  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}${window.location.pathname}?tab=boletin&etapa=${stageNumber}`
    : `https://fedeciclismo.com/boletin-cri-etapa-${stageNumber}`;

  useEffect(() => {
    if (!isOpen) return;

    QRCode.toDataURL(shareUrl, {
      width: 400,
      margin: 2,
      color: {
        dark: '#090A0F',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Error generating QR:', err));
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `FCC_QR_Boletin_Oficial_Etapa_${stageNumber}.png`;
    link.click();
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `🚴‍♂️ *FEDERACIÓN COLOMBIANA DE CICLISMO*\n*Colegio Nacional de Comisarios*\n\n📄 *Boletín Oficial No. ${stageNumber}*\n${stageName}\n\nAccede a las clasificaciones completas, tiempos en milésimas y sanciones oficiales escaneando o ingresando al siguiente enlace:\n${shareUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto no-print">
      <div className="w-full max-w-md bg-[#0F1422] border border-[#28354D] rounded-2xl p-6 shadow-2xl relative text-left my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center text-white shadow-lg shadow-rose-950/50">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white leading-tight">
              Código QR Oficial del Boletín
            </h3>
            <p className="text-xs text-rose-400 font-medium">
              Difusión a Equipos, Directores Deportivos y Prensa
            </p>
          </div>
        </div>

        {/* QR Display Card */}
        <div className="p-4 bg-white rounded-2xl shadow-xl flex flex-col items-center justify-center border border-slate-300">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Código QR Boletín Oficial FCC"
              className="w-56 h-56 object-contain rounded-lg"
            />
          ) : (
            <div className="w-56 h-56 flex items-center justify-center text-slate-500 text-xs font-mono">
              Generando QR oficial...
            </div>
          )}

          <div className="mt-2 text-center">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-900 block font-sans">
              Federación Colombiana de Ciclismo
            </span>
            <span className="text-[10px] text-slate-600 font-mono block">
              Boletín No. {stageNumber} · {stageName.slice(0, 32)}...
            </span>
          </div>
        </div>

        {/* Scanner Instruction */}
        <div className="mt-4 p-3 bg-[#131926] rounded-xl border border-[#202A3E] flex items-center gap-3 text-xs text-slate-300">
          <Smartphone className="w-5 h-5 text-rose-400 shrink-0" />
          <p className="text-[11px] leading-relaxed">
            Los directores de equipo pueden escanear este código con la cámara de su celular para abrir las clasificaciones oficiales y cuadro de honor al instante.
          </p>
        </div>

        {/* Direct Link Input */}
        <div className="mt-3">
          <label className="block text-slate-400 text-[10px] uppercase font-semibold mb-1">
            Enlace Directo del Boletín
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 bg-[#161D2D] border border-[#26334B] text-slate-200 text-xs font-mono px-3 py-2 rounded-lg truncate focus:outline-none"
            />
            <button
              onClick={handleCopyLink}
              className="px-3 py-2 rounded-lg bg-[#202B40] hover:bg-[#2A3955] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[#222C42]">
          <button
            onClick={handleShareWhatsApp}
            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-emerald-950/40 transition flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            <span>Enviar WhatsApp</span>
          </button>

          <button
            onClick={handleDownloadQR}
            className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-rose-950/40 transition flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Descargar PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Componente de código QR embebido directamente para visualización e impresión en el documento
 */
export const EmbeddedBulletinQRCode: React.FC<{ stageNumber: number }> = ({ stageNumber }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    const shareUrl = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?tab=boletin&etapa=${stageNumber}`
      : `https://fedeciclismo.com/boletin-${stageNumber}`;

    QRCode.toDataURL(shareUrl, {
      width: 130,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setDataUrl(url))
      .catch((err) => console.error(err));
  }, [stageNumber]);

  if (!dataUrl) return null;

  return (
    <div className="flex flex-col items-center justify-center p-2 bg-white rounded-lg border border-slate-300 shadow-sm print:border-slate-800">
      <img
        src={dataUrl}
        alt={`QR Boletín Etapa ${stageNumber}`}
        className="w-20 h-20 sm:w-24 sm:h-24 object-contain"
      />
      <span className="text-[8px] font-bold text-slate-800 text-center uppercase tracking-tighter mt-1 block">
        Escanear Boletín Oficial
      </span>
      <span className="text-[7px] text-slate-500 text-center font-mono block">
        Fedeciclismo Digital
      </span>
    </div>
  );
};
