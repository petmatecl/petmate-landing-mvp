import { Hr, Link, Text } from '@react-email/components';

// Sprint EMAILS-UNSUBSCRIBE-UNIFIED PR 2 (2026-12-01). Footer compartido
// con link opt-out para los 4 templates de notificación categorizable
// (mensajes, resenas, invitaciones, recordatorios). NudgePerfilEmail
// usa patrón equivalente inline — no se migra en este PR para no mezclar
// cambios cosméticos con el sprint unsubscribe unificado.
//
// Props:
//   unsubscribeUrl: URL ya firmada con token + category. Generada en el
//     caller (endpoint o cron) con signUnsubscribeToken + ?c=<category>.
//   categoryLabel: etiqueta humana corta ("de mensajes", "de reseñas",
//     "de invitaciones", "de recordatorios") — se concatena al copy
//     "¿No quieres recibir más emails...". Opcional; default genérico.

interface Props {
    unsubscribeUrl: string | null | undefined;
    categoryLabel?: string;
}

export default function UnsubscribeFooter({ unsubscribeUrl, categoryLabel }: Props) {
    if (!unsubscribeUrl) return null;
    const suffix = categoryLabel ? ` ${categoryLabel}` : '';
    return (
        <>
            <Hr style={{ borderColor: '#e5e7eb', margin: '32px 0 16px' }} />
            <Text style={{ fontSize: '12px', lineHeight: '18px', color: '#94a3b8', textAlign: 'center' }}>
                Pawnecta — Conectando mascotas con cuidadores de confianza
            </Text>
            <Text style={{ fontSize: '12px', lineHeight: '18px', color: '#94a3b8', textAlign: 'center' }}>
                ¿No quieres recibir más emails{suffix}?{' '}
                <Link href={unsubscribeUrl} style={{ color: '#64748b', textDecoration: 'underline' }}>
                    Dejar de recibir
                </Link>
            </Text>
        </>
    );
}
