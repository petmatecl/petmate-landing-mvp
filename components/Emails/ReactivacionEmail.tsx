import * as React from 'react';
import {
    Html,
    Head,
    Body,
    Container,
    Heading,
    Text,
    Section,
    Img,
    Link,
    Hr,
} from '@react-email/components';

// Sprint Fix B — correo de reactivación (2026-12-07, pedido PO en cola
// activa C3). Template React Email para proveedores aprobados con
// `last_sign_in_at < now() - 30 days` (inactividad > 30 días).
//
// Precondiciones:
//   - proveedores.estado = 'aprobado'
//   - proveedores.email_reactivacion_at IS NULL (idempotencia; una sola
//     vez por proveedor para esta pieza del journey; el PO decidirá si
//     agregar re-envíos en otra pieza).
//   - auth.users.last_sign_in_at < now() - interval '30 days'.
//   - Opt-out global: user_email_preferences.marketing_opt_out != true
//     (futuro gate anti-spam legal; tabla pendiente de crear).
//
// Convenciones:
//   - Cero emojis (EMAILS-EMOJI-POLICY 2026-11-23).
//   - Español chileno tuteo (anti-voseo blacklist aplicable).
//   - Max 600px container, fuente sans-serif inline, cero clases CSS.
//   - Iconos Lucide se omiten en emails (clients no renderizan SVG
//     complejo); solo texto + imagen del logo.

interface ReactivacionEmailProps {
    nombre: string;
    diasInactivo: number;
    panelUrl: string;
    unsubscribeUrl?: string;
}

export function ReactivacionEmail(props: Readonly<ReactivacionEmailProps>): React.ReactElement {
    const { nombre, diasInactivo, panelUrl, unsubscribeUrl } = props;
    const baseUrl = 'https://www.pawnecta.com';

    return (
        <Html lang="es">
            <Head />
            <Body style={{ fontFamily: 'sans-serif', backgroundColor: '#ffffff' }}>
                <Container style={{ margin: '0 auto', padding: '20px 0 48px', maxWidth: '600px' }}>
                    <Img
                        src={`${baseUrl}/pawnecta_logo_final-trans.png`}
                        width="150"
                        alt="Pawnecta"
                        style={{ margin: '0 auto 24px' }}
                    />
                    <Heading style={{ fontSize: '24px', fontWeight: 'bold', color: '#047857', marginBottom: '16px' }}>
                        {nombre}, tu perfil te espera
                    </Heading>
                    <Text style={{ fontSize: '16px', color: '#1e293b', lineHeight: '1.6', marginBottom: '16px' }}>
                        Hace {diasInactivo} días que no entras a Pawnecta. Mientras tanto hay tutores buscando servicios como el tuyo en tu comuna.
                    </Text>
                    <Text style={{ fontSize: '16px', color: '#1e293b', lineHeight: '1.6', marginBottom: '24px' }}>
                        Entra al panel, revisa tus solicitudes y mantén tu disponibilidad actualizada para seguir recibiendo contactos.
                    </Text>
                    <Section style={{ textAlign: 'center', marginBottom: '32px' }}>
                        <Link
                            href={panelUrl}
                            style={{
                                backgroundColor: '#047857',
                                color: '#ffffff',
                                padding: '14px 28px',
                                borderRadius: '12px',
                                textDecoration: 'none',
                                fontWeight: 'bold',
                                fontSize: '16px',
                                display: 'inline-block',
                            }}
                        >
                            Entrar a mi panel
                        </Link>
                    </Section>
                    <Text style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '8px' }}>
                        Si ya no quieres ofrecer tus servicios en Pawnecta, puedes pausar tu cuenta desde el panel sin perder tu historial de reseñas.
                    </Text>
                    <Hr style={{ borderColor: '#e2e8f0', margin: '32px 0' }} />
                    <Text style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6' }}>
                        Saludos cordiales,<br />El equipo de Pawnecta
                    </Text>
                    {unsubscribeUrl && (
                        <Text style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', marginTop: '24px' }}>
                            <Link href={unsubscribeUrl} style={{ color: '#94a3b8', textDecoration: 'underline' }}>
                                No quiero recibir estos correos
                            </Link>
                        </Text>
                    )}
                </Container>
            </Body>
        </Html>
    );
}
