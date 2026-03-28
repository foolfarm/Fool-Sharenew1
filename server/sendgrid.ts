// SendGrid integration for sending emails
import sgMail from '@sendgrid/mail';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=sendgrid',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key || !connectionSettings.settings.from_email)) {
    throw new Error('SendGrid not connected');
  }
  return { apiKey: connectionSettings.settings.api_key, email: connectionSettings.settings.from_email };
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
export async function getUncachableSendGridClient() {
  const { apiKey, email } = await getCredentials();
  sgMail.setApiKey(apiKey);
  return {
    client: sgMail,
    fromEmail: email
  };
}

function buildEmailHtml(options: {
  displayName: string;
  headline: string;
  bodyText: string;
  itemTitle: string;
  itemIcon: string;
  buttonText: string;
  buttonUrl: string;
  footerNote: string;
}): string {
  const { displayName, headline, bodyText, itemTitle, itemIcon, buttonText, buttonUrl, footerNote } = options;

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headline}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%;">
          
          <!-- Logo -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width: 36px; height: 36px; background-color: #18181b; border-radius: 8px; text-align: center; vertical-align: middle;">
                    <span style="color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; line-height: 36px;">F</span>
                  </td>
                  <td style="padding-left: 10px;">
                    <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 20px; font-weight: 700; color: #18181b; letter-spacing: -0.3px;">FoolShare</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04);">
                
                <!-- Gradient Header Bar -->
                <tr>
                  <td style="height: 4px; background: linear-gradient(90deg, #18181b 0%, #3f3f46 50%, #18181b 100%);"></td>
                </tr>

                <!-- Content -->
                <tr>
                  <td style="padding: 40px 36px 36px 36px;">
                    
                    <!-- Headline -->
                    <h1 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 22px; font-weight: 700; color: #18181b; margin: 0 0 12px 0; line-height: 1.3;">${headline}</h1>
                    
                    <!-- Body text -->
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; color: #52525b; line-height: 1.6; margin: 0 0 28px 0;">
                      <strong style="color: #18181b;">${displayName}</strong> ${bodyText}
                    </p>

                    <!-- Document/Folder Card -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 28px;">
                      <tr>
                        <td style="padding: 18px 20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="width: 40px; vertical-align: middle;">
                                <div style="width: 40px; height: 40px; background-color: #18181b; border-radius: 8px; text-align: center; line-height: 40px;">
                                  <span style="color: #ffffff; font-size: 18px;">${itemIcon}</span>
                                </div>
                              </td>
                              <td style="padding-left: 14px; vertical-align: middle;">
                                <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 600; color: #18181b; margin: 0; line-height: 1.3;">${itemTitle}</p>
                                <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; color: #a1a1aa; margin: 4px 0 0 0;">Condiviso tramite FoolShare</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- CTA Button -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center">
                          <table role="presentation" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="background-color: #18181b; border-radius: 10px;">
                                <a href="${buttonUrl}" target="_blank" style="display: inline-block; padding: 14px 40px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; letter-spacing: 0.2px;">
                                  ${buttonText} &rarr;
                                </a>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- Divider -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0 0 0;">
                      <tr>
                        <td style="border-top: 1px solid #e4e4e7; padding-top: 20px;">
                          <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa; line-height: 1.5; margin: 0; text-align: center;">
                            ${footerNote}
                          </p>
                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Bottom Footer -->
          <tr>
            <td style="padding: 24px 0; text-align: center;">
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; color: #a1a1aa; margin: 0; line-height: 1.5;">
                Questa email è stata inviata tramite <strong style="color: #71717a;">FoolShare</strong> — la piattaforma sicura per la condivisione di documenti.
              </p>
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; color: #d4d4d8; margin: 8px 0 0 0;">
                Se non ti aspettavi questa email, puoi ignorarla in sicurezza.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Send document share invitation email
export async function sendDocumentInvitation(
  toEmail: string,
  documentTitle: string,
  shareUrl: string,
  senderName?: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();
    
    const displayName = senderName || 'Un utente';
    
    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject: `${displayName} ti ha inviato un documento tramite FoolShare`,
      text: `${displayName} ti ha inviato un documento tramite FoolShare.\n\nDocumento: ${documentTitle}\n\nClicca su questo link per accedere al documento: ${shareUrl}\n\nTi ricordiamo che per accedere al documento è necessaria la registrazione sul servizio FoolShare.`,
      html: buildEmailHtml({
        displayName,
        headline: 'Hai ricevuto un documento',
        bodyText: 'ti ha inviato un documento tramite FoolShare. Clicca il pulsante qui sotto per visualizzarlo.',
        itemTitle: documentTitle,
        itemIcon: '&#128196;',
        buttonText: 'Apri il documento',
        buttonUrl: shareUrl,
        footerNote: 'Per accedere al documento è necessario effettuare il login o registrarsi gratuitamente su FoolShare.',
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Document invitation sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending document invitation:', error);
    return false;
  }
}

function buildSimpleEmailHtml(options: {
  headline: string;
  bodyText: string;
  highlightLabel: string;
  highlightValue: string;
  footerNote: string;
}): string {
  const { headline, bodyText, highlightLabel, highlightValue, footerNote } = options;

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headline}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%;">
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width: 36px; height: 36px; background-color: #18181b; border-radius: 8px; text-align: center; vertical-align: middle;">
                    <span style="color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; line-height: 36px;">F</span>
                  </td>
                  <td style="padding-left: 10px;">
                    <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 20px; font-weight: 700; color: #18181b; letter-spacing: -0.3px;">FoolShare</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04);">
                <tr>
                  <td style="height: 4px; background: linear-gradient(90deg, #18181b 0%, #3f3f46 50%, #18181b 100%);"></td>
                </tr>
                <tr>
                  <td style="padding: 40px 36px 36px 36px;">
                    <h1 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 22px; font-weight: 700; color: #18181b; margin: 0 0 12px 0; line-height: 1.3;">${headline}</h1>
                    <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; color: #52525b; line-height: 1.6; margin: 0 0 28px 0;">${bodyText}</p>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 28px;">
                      <tr>
                        <td style="padding: 20px; text-align: center;">
                          <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">${highlightLabel}</p>
                          <p style="font-family: 'Courier New', Courier, monospace; font-size: 24px; font-weight: 700; color: #18181b; margin: 0; letter-spacing: 2px;">${highlightValue}</p>
                        </td>
                      </tr>
                    </table>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="border-top: 1px solid #e4e4e7; padding-top: 20px;">
                          <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa; line-height: 1.5; margin: 0; text-align: center;">${footerNote}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 0; text-align: center;">
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; color: #a1a1aa; margin: 0; line-height: 1.5;">
                Questa email è stata inviata tramite <strong style="color: #71717a;">FoolShare</strong> — la piattaforma sicura per la condivisione di documenti.
              </p>
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 11px; color: #d4d4d8; margin: 8px 0 0 0;">
                Se non ti aspettavi questa email, puoi ignorarla in sicurezza.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendPasswordResetEmail(
  toEmail: string,
  newPassword: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject: 'La tua nuova password - FoolShare',
      text: `Hai richiesto il recupero della password.\n\nLa tua nuova password è: ${newPassword}\n\nTi consigliamo di cambiarla al primo accesso dalle impostazioni del tuo profilo.\n\nSe non hai richiesto il recupero della password, contattaci immediatamente.`,
      html: buildSimpleEmailHtml({
        headline: 'Recupero Password',
        bodyText: 'Hai richiesto il recupero della password per il tuo account FoolShare.',
        highlightLabel: 'La tua nuova password',
        highlightValue: newPassword,
        footerNote: 'Ti consigliamo di cambiare la password al primo accesso dalle impostazioni del tuo profilo. Se non hai richiesto il recupero della password, contattaci immediatamente.',
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Password reset email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
}

// Send folder share invitation email
export async function sendFolderInvitation(
  toEmail: string,
  folderName: string,
  shareUrl: string,
  senderName?: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();
    
    const displayName = senderName || 'Un utente';
    
    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject: `${displayName} ti ha inviato una cartella tramite FoolShare`,
      text: `${displayName} ti ha inviato una cartella tramite FoolShare.\n\nCartella: ${folderName}\n\nClicca su questo link per accedere alla cartella: ${shareUrl}\n\nTi ricordiamo che per accedere ai documenti è necessaria la registrazione sul servizio FoolShare.`,
      html: buildEmailHtml({
        displayName,
        headline: 'Hai ricevuto una cartella',
        bodyText: 'ti ha inviato una cartella con documenti tramite FoolShare. Clicca il pulsante qui sotto per visualizzarla.',
        itemTitle: folderName,
        itemIcon: '&#128193;',
        buttonText: 'Apri la cartella',
        buttonUrl: shareUrl,
        footerNote: 'Per accedere ai documenti è necessario effettuare il login o registrarsi gratuitamente su FoolShare.',
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Folder invitation sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending folder invitation:', error);
    return false;
  }
}

export async function sendWelcomeEmail(
  toEmail: string,
  userName: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const appUrl = process.env.NODE_ENV === 'production' ? 'https://foolshare.xyz' : (process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : 'https://foolshare.xyz');

    const today = new Date();
    const trialStartDate = today.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

    const fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

    const html = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Benvenuto su FoolShare</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%;">

          <!-- Logo -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width: 36px; height: 36px; background-color: #18181b; border-radius: 8px; text-align: center; vertical-align: middle;">
                    <span style="color: #ffffff; font-family: ${fontFamily}; font-size: 16px; font-weight: 700; line-height: 36px;">F</span>
                  </td>
                  <td style="padding-left: 10px;">
                    <span style="font-family: ${fontFamily}; font-size: 20px; font-weight: 700; color: #18181b; letter-spacing: -0.3px;">FoolShare</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04);">

                <!-- Gradient Header Bar -->
                <tr>
                  <td style="height: 4px; background: linear-gradient(90deg, #18181b 0%, #3f3f46 50%, #18181b 100%);"></td>
                </tr>

                <!-- Content -->
                <tr>
                  <td style="padding: 40px 36px 36px 36px;">

                    <h1 style="font-family: ${fontFamily}; font-size: 22px; font-weight: 700; color: #18181b; margin: 0 0 12px 0; line-height: 1.3;">Benvenuto su FoolShare, ${userName}!</h1>

                    <p style="font-family: ${fontFamily}; font-size: 15px; color: #52525b; line-height: 1.6; margin: 0 0 24px 0;">
                      Siamo felici di averti a bordo! FoolShare è <strong style="color: #18181b;">la piattaforma professionale per la condivisione sicura di documenti</strong> con analytics avanzati, NDA digitali, firme elettroniche e data room per il fundraising.
                    </p>

                    <!-- Trial Announcement -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #18181b; border-radius: 10px; margin-bottom: 24px;">
                      <tr>
                        <td style="padding: 20px; text-align: center;">
                          <p style="font-family: ${fontFamily}; font-size: 15px; color: #ffffff; margin: 0 0 6px 0; font-weight: 600;">Per darti il benvenuto, ti offriamo un periodo di prova di 7 giorni con accesso illimitato a tutte le funzionalità Premium!</p>
                          <p style="font-family: ${fontFamily}; font-size: 13px; color: #a1a1aa; margin: 0;">Inizio trial: ${trialStartDate}</p>
                        </td>
                      </tr>
                    </table>

                    <!-- Plans Section Title -->
                    <p style="font-family: ${fontFamily}; font-size: 14px; font-weight: 700; color: #18181b; margin: 0 0 14px 0; text-transform: uppercase; letter-spacing: 0.5px;">I nostri piani</p>

                    <!-- Plan: Free -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 10px;">
                      <tr>
                        <td style="padding: 16px 20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="vertical-align: middle;">
                                <p style="font-family: ${fontFamily}; font-size: 15px; font-weight: 700; color: #18181b; margin: 0;">Free</p>
                                <p style="font-family: ${fontFamily}; font-size: 13px; color: #52525b; margin: 4px 0 0 0; line-height: 1.4;">Condivisione base, analytics essenziali, fino a 5 documenti</p>
                              </td>
                              <td style="vertical-align: middle; text-align: right; white-space: nowrap; padding-left: 16px;">
                                <span style="font-family: ${fontFamily}; font-size: 14px; font-weight: 700; color: #a1a1aa;">Gratis</span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- Plan: Premium -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 2px solid #18181b; border-radius: 10px; margin-bottom: 10px;">
                      <tr>
                        <td style="padding: 16px 20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="vertical-align: middle;">
                                <p style="font-family: ${fontFamily}; font-size: 15px; font-weight: 700; color: #18181b; margin: 0;">Premium</p>
                                <p style="font-family: ${fontFamily}; font-size: 13px; color: #52525b; margin: 4px 0 0 0; line-height: 1.4;">Documenti illimitati, NDA e firme elettroniche, analytics avanzati, white-label</p>
                              </td>
                              <td style="vertical-align: middle; text-align: right; white-space: nowrap; padding-left: 16px;">
                                <span style="font-family: ${fontFamily}; font-size: 14px; font-weight: 700; color: #18181b;">&euro;49/mese</span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- Plan: Project Room -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 28px;">
                      <tr>
                        <td style="padding: 16px 20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="vertical-align: middle;">
                                <p style="font-family: ${fontFamily}; font-size: 15px; font-weight: 700; color: #18181b; margin: 0;">Project Room</p>
                                <p style="font-family: ${fontFamily}; font-size: 13px; color: #52525b; margin: 4px 0 0 0; line-height: 1.4;">Data room per fundraising, soft commitment tracking, team management, tutte le funzionalità Premium</p>
                              </td>
                              <td style="vertical-align: middle; text-align: right; white-space: nowrap; padding-left: 16px;">
                                <span style="font-family: ${fontFamily}; font-size: 14px; font-weight: 700; color: #18181b;">&euro;99/mese</span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- CTA Button -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center">
                          <table role="presentation" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="background-color: #18181b; border-radius: 10px;">
                                <a href="${appUrl}" target="_blank" style="display: inline-block; padding: 14px 40px; font-family: ${fontFamily}; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; letter-spacing: 0.2px;">
                                  Accedi alla Dashboard &rarr;
                                </a>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- Divider -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0 0 0;">
                      <tr>
                        <td style="border-top: 1px solid #e4e4e7; padding-top: 20px;">
                          <p style="font-family: ${fontFamily}; font-size: 13px; color: #a1a1aa; line-height: 1.5; margin: 0; text-align: center;">
                            Inizia subito caricando il tuo primo documento dalla dashboard. Se hai bisogno di aiuto, rispondi a questa email.
                          </p>
                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Bottom Footer -->
          <tr>
            <td style="padding: 24px 0; text-align: center;">
              <p style="font-family: ${fontFamily}; font-size: 12px; color: #a1a1aa; margin: 0; line-height: 1.5;">
                Questa email è stata inviata tramite <strong style="color: #71717a;">FoolShare</strong> — la piattaforma sicura per la condivisione di documenti.
              </p>
              <p style="font-family: ${fontFamily}; font-size: 11px; color: #d4d4d8; margin: 8px 0 0 0;">
                Se non ti aspettavi questa email, puoi ignorarla in sicurezza.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject: 'Benvenuto su FoolShare! Il tuo trial gratuito è attivo',
      text: `Benvenuto su FoolShare, ${userName}! FoolShare è la piattaforma professionale per la condivisione sicura di documenti con analytics avanzati, NDA digitali, firme elettroniche e data room per il fundraising. Per darti il benvenuto, ti offriamo un periodo di prova di 7 giorni con accesso illimitato a tutte le funzionalità Premium! Inizio trial: ${trialStartDate}. Accedi alla dashboard: ${appUrl}`,
      html,
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Welcome email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return false;
  }
}

export async function sendCommitmentConfirmation(
  toEmail: string,
  investorName: string,
  projectName: string,
  amount: number,
  currency: string,
  shareId: string,
  cancellationToken: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const baseUrl = process.env.NODE_ENV === 'production' ? 'https://foolshare.xyz' : (process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : 'https://foolshare.xyz');
    const projectUrl = `${baseUrl}/p/${shareId}`;
    const cancelUrl = `${baseUrl}/p/${shareId}?cancel=${cancellationToken}`;
    const modifyUrl = `${baseUrl}/p/${shareId}?modify=${cancellationToken}`;

    const formattedAmount = new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency || 'EUR' }).format(amount / 100);

    const fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

    const html = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Conferma soft commitment</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%;">

          <!-- Logo -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width: 36px; height: 36px; background-color: #18181b; border-radius: 8px; text-align: center; vertical-align: middle;">
                    <span style="color: #ffffff; font-family: ${fontFamily}; font-size: 16px; font-weight: 700; line-height: 36px;">F</span>
                  </td>
                  <td style="padding-left: 10px;">
                    <span style="font-family: ${fontFamily}; font-size: 20px; font-weight: 700; color: #18181b; letter-spacing: -0.3px;">FoolShare</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04);">

                <!-- Gradient Header Bar -->
                <tr>
                  <td style="height: 4px; background: linear-gradient(90deg, #18181b 0%, #3f3f46 50%, #18181b 100%);"></td>
                </tr>

                <!-- Content -->
                <tr>
                  <td style="padding: 40px 36px 36px 36px;">

                    <h1 style="font-family: ${fontFamily}; font-size: 22px; font-weight: 700; color: #18181b; margin: 0 0 12px 0; line-height: 1.3;">Conferma Soft Commitment</h1>

                    <p style="font-family: ${fontFamily}; font-size: 15px; color: #52525b; line-height: 1.6; margin: 0 0 24px 0;">
                      Ciao <strong style="color: #18181b;">${investorName}</strong>, il tuo soft commitment per il progetto <strong style="color: #18181b;">${projectName}</strong> è stato ricevuto con successo.
                    </p>

                    <!-- Commitment Details -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; margin-bottom: 24px;">
                      <tr>
                        <td style="padding: 20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="vertical-align: middle;">
                                <p style="font-family: ${fontFamily}; font-size: 13px; color: #a1a1aa; margin: 0 0 4px 0; text-transform: uppercase; letter-spacing: 0.5px;">Progetto</p>
                                <p style="font-family: ${fontFamily}; font-size: 15px; font-weight: 600; color: #18181b; margin: 0;">${projectName}</p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-top: 14px; vertical-align: middle;">
                                <p style="font-family: ${fontFamily}; font-size: 13px; color: #a1a1aa; margin: 0 0 4px 0; text-transform: uppercase; letter-spacing: 0.5px;">Importo</p>
                                <p style="font-family: ${fontFamily}; font-size: 20px; font-weight: 700; color: #18181b; margin: 0;">${formattedAmount}</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- CTA Button -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px;">
                      <tr>
                        <td align="center">
                          <table role="presentation" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="background-color: #18181b; border-radius: 10px;">
                                <a href="${projectUrl}" target="_blank" style="display: inline-block; padding: 14px 40px; font-family: ${fontFamily}; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; letter-spacing: 0.2px;">
                                  Vai al progetto &rarr;
                                </a>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- Divider -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 28px 0 0 0;">
                      <tr>
                        <td style="border-top: 1px solid #e4e4e7; padding-top: 20px;">
                          <p style="font-family: ${fontFamily}; font-size: 13px; color: #a1a1aa; line-height: 1.5; margin: 0; text-align: center;">
                            Puoi <a href="${modifyUrl}" style="color: #52525b; text-decoration: underline;">modificare l'importo</a> oppure <a href="${cancelUrl}" style="color: #52525b; text-decoration: underline;">annullare il commitment</a> in qualsiasi momento.
                          </p>
                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Bottom Footer -->
          <tr>
            <td style="padding: 24px 0; text-align: center;">
              <p style="font-family: ${fontFamily}; font-size: 12px; color: #a1a1aa; margin: 0; line-height: 1.5;">
                Questa email è stata inviata tramite <strong style="color: #71717a;">FoolShare</strong> — la piattaforma sicura per la condivisione di documenti.
              </p>
              <p style="font-family: ${fontFamily}; font-size: 11px; color: #d4d4d8; margin: 8px 0 0 0;">
                Se non ti aspettavi questa email, puoi ignorarla in sicurezza.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject: `Conferma soft commitment - ${projectName} | FoolShare`,
      text: `Ciao ${investorName}, il tuo soft commitment per il progetto ${projectName} è stato ricevuto con successo. Importo: ${formattedAmount}. Vai al progetto: ${projectUrl}. Per modificare l'importo: ${modifyUrl}. Per annullare il commitment: ${cancelUrl}`,
      html,
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Commitment confirmation email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending commitment confirmation email:', error);
    return false;
  }
}

export async function sendCommitmentNotificationToOwner(
  ownerEmail: string,
  ownerName: string,
  projectName: string,
  investorName: string,
  investorEmail: string,
  amount: number,
  currency: string,
  note: string | null,
  projectEditUrl: string,
  options?: { recipientEmail?: string; totalCommitted?: number }
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const toEmail = options?.recipientEmail || ownerEmail;
    const formattedAmount = new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency || 'EUR' }).format(amount / 100);
    const formattedTotal = options?.totalCommitted != null
      ? new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency || 'EUR' }).format(options.totalCommitted / 100)
      : null;

    const totalLine = formattedTotal ? `<br><strong>Totale commitment attuali:</strong> ${formattedTotal}` : '';
    const totalLineText = formattedTotal ? `\nTotale commitment attuali: ${formattedTotal}\n` : '';

    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: investorEmail, name: investorName },
      subject: `Nuovo soft commitment ricevuto per ${projectName} - FoolShare`,
      text: `Gentile ${ownerName},\n\nHai ricevuto un nuovo soft commitment per il progetto "${projectName}".\n\nInvestitore: ${investorName}\nEmail: ${investorEmail}\nImporto: ${formattedAmount}\n${note ? `Nota: ${note}\n` : ''}${totalLineText}\nAccedi al tuo progetto per gestire i commitment: ${projectEditUrl}\n\nCordiali saluti,\nFoolShare`,
      html: buildEmailHtml({
        displayName: ownerName,
        headline: 'Nuovo Soft Commitment Ricevuto',
        bodyText: `hai ricevuto un nuovo soft commitment per il progetto <strong>"${projectName}"</strong>.<br><br><strong>Investitore:</strong> ${investorName}<br><strong>Email:</strong> ${investorEmail}<br><strong>Importo:</strong> ${formattedAmount}${note ? `<br><strong>Nota:</strong> ${note}` : ''}${totalLine}`,
        itemTitle: `${projectName} — ${formattedAmount}`,
        itemIcon: '📈',
        buttonText: 'Gestisci Commitment',
        buttonUrl: projectEditUrl,
        footerNote: 'Puoi gestire i commitment dalla pagina di modifica del progetto.',
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Commitment notification email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending commitment notification to owner:', error);
    return false;
  }
}

export async function sendCommitmentUpdateToInvestors(
  investorEmails: { email: string; name: string }[],
  projectName: string,
  newInvestorName: string,
  newAmount: number,
  totalCommitted: number,
  currency: string,
  shareId: string
): Promise<boolean> {
  if (investorEmails.length === 0) return true;
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const baseUrl = process.env.NODE_ENV === 'production' ? 'https://foolshare.xyz' : (process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : 'https://foolshare.xyz');
    const projectUrl = `${baseUrl}/p/${shareId}`;
    const cur = currency || 'EUR';
    const formattedNewAmount = new Intl.NumberFormat('it-IT', { style: 'currency', currency: cur }).format(newAmount / 100);
    const formattedTotal = new Intl.NumberFormat('it-IT', { style: 'currency', currency: cur }).format(totalCommitted / 100);

    const results = await Promise.allSettled(
      investorEmails.map(investor => {
        const msg = {
          to: investor.email,
          from: { email: fromEmail, name: 'FoolShare' },
          subject: `Aggiornamento raccolta: ${projectName} - FoolShare`,
          html: buildEmailHtml({
            displayName: investor.name,
            headline: 'Nuovo commitment sul progetto',
            bodyText: `un nuovo investitore ha espresso interesse per il progetto <strong>"${projectName}"</strong> a cui partecipi anche tu.<br><br><strong>Nuovo commitment:</strong> ${formattedNewAmount}<br><strong>Totale raccolto attuale:</strong> ${formattedTotal}`,
            itemTitle: `${projectName} — ${formattedTotal} raccolti`,
            itemIcon: '📊',
            buttonText: 'Vedi Progetto',
            buttonUrl: projectUrl,
            footerNote: 'Ricevi questa email perché hai espresso un soft commitment per questo progetto.',
          }),
          trackingSettings: {
            clickTracking: { enable: false, enableText: false },
          },
        };
        return client.send(msg);
      })
    );

    const sent = results.filter(r => r.status === 'fulfilled').length;
    console.log(`Commitment update emails sent: ${sent}/${investorEmails.length} for project ${projectName}`);
    return true;
  } catch (error) {
    console.error('Error sending commitment update to investors:', error);
    return false;
  }
}

export async function sendContactForm(
  data: {
    fullName: string;
    company: string;
    email: string;
    phone?: string;
    message: string;
    subject?: string;
    headline?: string;
    toEmail?: string;
  }
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const emailSubject = data.subject || `[StreamSafer] Richiesta da ${data.fullName} - ${data.company}`;
    const emailHeadline = data.headline || 'Nuova Richiesta StreamSafer';

    const msg = {
      to: data.toEmail || fromEmail,
      from: fromEmail,
      replyTo: data.email,
      subject: emailSubject,
      html: buildSimpleEmailHtml({
        headline: emailHeadline,
        bodyText: `<strong>${data.fullName}</strong> di <strong>${data.company}</strong> ha inviato una richiesta.<br><br>Email: ${data.email}${data.phone ? `<br>Telefono: ${data.phone}` : ''}<br><br>Messaggio:<br>${data.message.replace(/\n/g, '<br>')}`,
        highlightLabel: 'Azienda',
        highlightValue: data.company,
        footerNote: `Rispondi direttamente a ${data.email}`,
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`Contact form email sent from ${data.email}`);
    return true;
  } catch (error) {
    console.error('Error sending contact form email:', error);
    return false;
  }
}

export async function sendNewsletter(
  toEmail: string,
  subject: string,
  htmlBody: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

    const fullHtml = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%;">
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width: 36px; height: 36px; background-color: #18181b; border-radius: 8px; text-align: center; vertical-align: middle;">
                    <span style="color: #ffffff; font-family: ${fontFamily}; font-size: 16px; font-weight: 700; line-height: 36px;">F</span>
                  </td>
                  <td style="padding-left: 10px;">
                    <span style="font-family: ${fontFamily}; font-size: 20px; font-weight: 700; color: #18181b; letter-spacing: -0.3px;">FoolShare</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04);">
                <tr>
                  <td style="height: 4px; background: linear-gradient(90deg, #18181b 0%, #3f3f46 50%, #18181b 100%);"></td>
                </tr>
                <tr>
                  <td style="padding: 40px 36px 36px 36px;">
                    ${htmlBody}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 0; text-align: center;">
              <p style="font-family: ${fontFamily}; font-size: 12px; color: #a1a1aa; margin: 0; line-height: 1.5;">
                Questa email è stata inviata tramite <strong style="color: #71717a;">FoolShare</strong> — la piattaforma sicura per la condivisione di documenti.
              </p>
              <p style="font-family: ${fontFamily}; font-size: 11px; color: #d4d4d8; margin: 8px 0 0 0;">
                Se non desideri più ricevere queste comunicazioni, contattaci a info@foolfarm.com
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject,
      html: fullHtml,
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    return true;
  } catch (error) {
    console.error(`Error sending newsletter to ${toEmail}:`, error);
    return false;
  }
}

export async function sendMaOfferAcceptedEmail(
  toEmail: string,
  buyerName: string,
  projectName: string,
  amount: number,
  currency: string,
  shareId: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();

    const baseUrl = process.env.NODE_ENV === 'production' ? 'https://foolshare.xyz' : (process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : 'https://foolshare.xyz');
    const projectUrl = `${baseUrl}/p/${shareId}`;

    const formattedAmount = new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency || 'EUR' }).format(amount / 100);

    const msg = {
      to: toEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: 'info@foolfarm.com', name: 'FoolShare' },
      subject: `La tua proposta di acquisto è stata accettata - FoolShare`,
      text: `Gentile ${buyerName},\n\nLa tua proposta di acquisto per il progetto "${projectName}" del valore di ${formattedAmount} è stata accettata dal venditore.\n\nVisita il progetto: ${projectUrl}\n\nIl venditore ti contatterà per procedere con i passi successivi.\n\nCordiali saluti,\nFoolShare`,
      html: buildEmailHtml({
        displayName: buyerName,
        headline: 'Proposta di Acquisto Accettata',
        bodyText: `la tua proposta di acquisto del valore di <strong>${formattedAmount}</strong> per il progetto <strong>"${projectName}"</strong> è stata accettata dal venditore. Il venditore ti contatterà per procedere con i passi successivi della trattativa.`,
        itemTitle: `${projectName} — ${formattedAmount}`,
        itemIcon: '🤝',
        buttonText: 'Visualizza Progetto',
        buttonUrl: projectUrl,
        footerNote: 'Questa è una notifica automatica generata da FoolShare. Per qualsiasi domanda, rispondi a questa email.',
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`M&A offer acceptance email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending M&A offer acceptance email:', error);
    return false;
  }
}

export async function sendMaOfferReceivedEmail(
  sellerEmail: string,
  sellerName: string,
  projectName: string,
  buyerName: string,
  buyerEmail: string,
  amount: number,
  currency: string,
  note: string | null,
  projectEditUrl: string
): Promise<boolean> {
  try {
    const { client, fromEmail } = await getUncachableSendGridClient();
    
    const formattedAmount = new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency || 'EUR' }).format(amount / 100);

    const msg = {
      to: sellerEmail,
      from: { email: fromEmail, name: 'FoolShare' },
      replyTo: { email: buyerEmail, name: buyerName },
      subject: `Nuova proposta di acquisto ricevuta per ${projectName} - FoolShare`,
      text: `Gentile ${sellerName},\n\nHai ricevuto una nuova proposta di acquisto per il progetto "${projectName}".\n\nAcquirente: ${buyerName}\nEmail: ${buyerEmail}\nImporto offerto: ${formattedAmount}\n${note ? `Note: ${note}\n` : ''}\nAccedi al tuo progetto per accettare o rifiutare la proposta: ${projectEditUrl}\n\nCordiali saluti,\nFoolShare`,
      html: buildEmailHtml({
        displayName: sellerName,
        headline: 'Nuova Proposta di Acquisto',
        bodyText: `hai ricevuto una nuova proposta di acquisto per il progetto <strong>"${projectName}"</strong>.<br><br><strong>Acquirente:</strong> ${buyerName}<br><strong>Email:</strong> ${buyerEmail}<br><strong>Importo offerto:</strong> ${formattedAmount}${note ? `<br><strong>Note:</strong> ${note}` : ''}`,
        itemTitle: `${projectName} — ${formattedAmount}`,
        itemIcon: '&#x1F4B0;',
        buttonText: 'Gestisci Proposte',
        buttonUrl: projectEditUrl,
        footerNote: 'Puoi accettare o rifiutare la proposta dalla pagina di gestione del progetto.',
      }),
      trackingSettings: {
        clickTracking: { enable: false, enableText: false },
      },
    };

    await client.send(msg);
    console.log(`M&A offer received email sent to ${sellerEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending M&A offer received email:', error);
    return false;
  }
}
