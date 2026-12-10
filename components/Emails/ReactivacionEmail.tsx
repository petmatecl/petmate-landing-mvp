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
    Preview,
} from '@react-email/components';

// Sprint Fix B — correo de reactivación. Template actualizado 2026-12-09
// al copy aprobado por PO (dispatch vespertino) para 2 segmentos:
//   - A: proveedor ingresó alguna vez pero no publicó.
//   - B: proveedor nunca ingresó después del signup.
//
// Precondiciones (RPC `proveedores_candidatos_reactivacion` nueva):
//   - proveedores.estado = 'aprobado'
//   - proveedores.email_reactivacion_at IS NULL (idempotencia)
//   - auth.users.created_at < now() - 14 days
//   - Para A: auth.users.last_sign_in_at IS NOT NULL
//   - Para B: auth.users.last_sign_in_at IS NULL
//   - NOT EXISTS servicios_publicados activos del proveedor
//
// Convenciones:
//   - Cero emojis (EMAILS-EMOJI-POLICY 2026-11-23).
//   - Español chileno tuteo (anti-voseo blacklist aplicable).
//   - Max 600px container, fuente sans-serif inline, cero clases CSS.
//   - Cero PII en URLs del correo (link recuperación va al form sin email).
//   - Reply-To contacto@pawnecta.com setea el endpoint al enviar.

interface ReactivacionEmailProps {
    nombre: string;
    segmento: 'A' | 'B';
    panelUrl: string;
    recuperarUrl: string;
    unsubscribeUrl?: string;
}

export function ReactivacionEmail(props: Readonly<ReactivacionEmailProps>): React.ReactElement {
    const { nombre, segmento, panelUrl, recuperarUrl, unsubscribeUrl } = props;
    const baseUrl = 'https://www.pawnecta.com';

    return (
        <Html lang="es">
            <Head />
            <Preview>Tu cuenta está activa y lista. Falta solo tu primer servicio para que tutores de Chile puedan conocerte.</Preview>
            <Body style={{ fontFamily: 'sans-serif', backgroundColor: '#ffffff' }}>
                <Container style={{ margin: '0 auto', padding: '20px 0 48px', maxWidth: '600px' }}>
                    <Img
                        src={`${baseUrl}/pawnecta_logo_final-trans.png`}
                        width="150"
                        alt="Pawnecta"
                        style={{ margin: '0 auto 24px' }}
                    />
                    <Heading style={{ fontSize: '22px', fontWeight: 'bold', color: '#047857', marginBottom: '16px' }}>
                        {nombre}, tu perfil en Pawnecta está listo
                    </Heading>
                    <Text style={{ fontSize: '16px', color: '#1e293b', lineHeight: '1.6', marginBottom: '16px' }}>
                        Hola {nombre},
                    </Text>
                    <Text style={{ fontSize: '16px', color: '#1e293b', lineHeight: '1.6', marginBottom: '16px' }}>
                        Vimos que creaste tu cuenta en Pawnecta hace un tiempo y aún no publicaste tu primer servicio. Queremos acompañarte en ese paso.
                    </Text>
                    <Text style={{ fontSize: '16px', color: '#1e293b', lineHeight: '1.6', marginBottom: segmento === 'B' ? '16px' : '24px' }}>
                        Tu cuenta ya está activa. Lo único que falta es tu primer servicio para que los tutores de tu comuna puedan encontrarte y contactarte.
                    </Text>

                    {segmento === 'B' && (
                        <Text style={{ fontSize: '16px', color: '#1e293b', lineHeight: '1.6', marginBottom: '24px' }}>
                            Si no recuerdas tu clave, puedes crear una nueva en un minuto desde la{' '}
                            <Link href={recuperarUrl} style={{ color: '#047857', textDecoration: 'underline' }}>
                                página de inicio de sesión
                            </Link>
                            , con este mismo correo.
                        </Text>
                    )}

                    <Section style={{ textAlign: 'center', marginBottom: '28px' }}>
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
                            Publicar mi primer servicio
                        </Link>
                    </Section>

                    <Text style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '8px' }}>
                        Si tienes dudas sobre qué datos incluir, mira{' '}
                        <Link href={`${baseUrl}/explorar`} style={{ color: '#047857', textDecoration: 'underline' }}>
                            ejemplos reales de servicios publicados
                        </Link>
                        .
                    </Text>
                    <Text style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', marginBottom: '8px' }}>
                        Si prefieres que cerremos tu cuenta, responde este correo.
                    </Text>

                    <Hr style={{ borderColor: '#e2e8f0', margin: '32px 0' }} />
                    <Text style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6' }}>
                        Equipo Pawnecta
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
