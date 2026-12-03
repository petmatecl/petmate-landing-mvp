// components/Proveedor/FotoRecordatorioBanner.tsx
// ----------------------------------------------------------------------------
// Sprint PRIMER-SERVICIO Fix A (2026-12-02, pedido PO) — segundo paso del flow:
// después de publicar el primer servicio, el proveedor sin foto de perfil ve
// un banner con selector directo + cámara en mobile.
//
// Visibilidad: el padre decide (servicios.length >= 1 AND foto_perfil IS NULL).
//
// Eventos GA4:
//   `foto_banner_visto`       — mount del banner.
//   `foto_selector_abierto`   — click al botón que abre file picker.
//   `foto_subida`             — upload success.
//   `foto_error_subida`       — fallo capturado con `{reason}`.
//
// UX:
//   - `<input type="file" accept="image/*" capture="user">` → abre cámara
//     frontal directa en Android/iOS cuando el dispositivo lo permite; en
//     desktop abre el picker nativo.
//   - Validaciones client-side pre-upload: tamaño <= 10 MB, formato en
//     whitelist (jpeg/jpg/png/webp/heic). HEIC de iPhone se sube como blob.
//
// El componente es inline (sin sticky), por eso no necesita referencia a
// `--cookie-banner-h`.
// ----------------------------------------------------------------------------
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { ImageIcon, Camera } from 'lucide-react';
import { trackEvent } from '../../lib/gtag';
import { supabase } from '../../lib/supabaseClient';

interface Props {
    userId: string;
    onFotoSubida: (url: string) => void;
}

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const FORMATOS_ACEPTADOS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

type ErrorReason = 'tamano_excedido' | 'formato_invalido' | 'network' | 'other';

function classifyError(err: unknown): ErrorReason {
    const msg = String((err as Error)?.message || err || '').toLowerCase();
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('econnreset')) return 'network';
    return 'other';
}

export default function FotoRecordatorioBanner({ userId, onFotoSubida }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [subiendo, setSubiendo] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        trackEvent('foto_banner_visto');
    }, []);

    const handleClick = () => {
        trackEvent('foto_selector_abierto');
        setErrorMsg(null);
        inputRef.current?.click();
    };

    const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > MAX_SIZE_BYTES) {
            trackEvent('foto_error_subida', { reason: 'tamano_excedido' });
            setErrorMsg('La imagen pesa más de 10 MB. Elige una más liviana o toma una nueva.');
            return;
        }
        if (!FORMATOS_ACEPTADOS.includes(file.type.toLowerCase())) {
            trackEvent('foto_error_subida', { reason: 'formato_invalido' });
            setErrorMsg('Formato no aceptado. Usa JPG, PNG, WEBP o HEIC.');
            return;
        }

        setSubiendo(true);
        try {
            const fileExt = file.name.split('.').pop() || 'jpg';
            const filePath = `${userId}/avatar.${fileExt}`;
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file, { upsert: true });
            if (uploadError) throw uploadError;

            const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(filePath);
            const url = `${publicData.publicUrl}?t=${Date.now()}`;

            const { error: updateError } = await supabase
                .from('proveedores')
                .update({ foto_perfil: url })
                .eq('auth_user_id', userId);
            if (updateError) throw updateError;

            trackEvent('foto_subida', { tamano_bytes: file.size, formato: file.type });
            onFotoSubida(url);
            setSubiendo(false);
        } catch (err) {
            const reason = classifyError(err);
            trackEvent('foto_error_subida', { reason });
            setErrorMsg(
                reason === 'network'
                    ? 'No pudimos subir la imagen. Revisa tu conexión e inténtalo de nuevo.'
                    : 'No pudimos subir la imagen. Intenta con otra foto.'
            );
            setSubiendo(false);
        }
    };

    return (
        <div className="mt-6 bg-white rounded-2xl border border-accent-200 p-5 md:p-6 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="w-14 h-14 bg-accent-50 text-accent-700 rounded-xl flex items-center justify-center shrink-0">
                    <Camera size={28} />
                </div>
                <div className="flex-1 min-w-0">
                    <h4 className="text-base md:text-lg font-semibold text-slate-900 mb-1">
                        Agrega tu foto o el logo de tu negocio
                    </h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        Los perfiles con foto, logo o una imagen con tu mascota generan más confianza y reciben más consultas.
                    </p>
                    {errorMsg && (
                        <p className="mt-2 text-sm text-red-600" role="alert">{errorMsg}</p>
                    )}
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <button
                        onClick={handleClick}
                        disabled={subiendo}
                        className="flex-1 md:flex-initial bg-accent-600 hover:bg-accent-700 disabled:bg-accent-300 transition-colors text-white font-medium py-2.5 px-5 rounded-xl flex items-center justify-center gap-2"
                    >
                        <ImageIcon size={18} />
                        {subiendo ? 'Subiendo...' : 'Subir imagen'}
                    </button>
                </div>
            </div>
            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/heic,image/heif"
                capture="user"
                onChange={handleChange}
                className="hidden"
            />
        </div>
    );
}
