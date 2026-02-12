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
      subject: `${displayName} ti ha condiviso un documento su FoolShare`,
      text: `${displayName} ti ha condiviso un documento su FoolShare.\n\nDocumento: ${documentTitle}\n\nClicca su questo link per accedere al documento: ${shareUrl}\n\nSe non hai ancora un account FoolShare, dovrai registrarti per visualizzare il documento.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <div style="width: 32px; height: 32px; background: #1a1a1a; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center;">
                <span style="color: white; font-size: 14px; font-weight: bold;">F</span>
              </div>
              <span style="font-size: 18px; font-weight: 600; color: #1a1a1a;">FoolShare</span>
            </div>
          </div>
          
          <div style="background: #ffffff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 32px;">
            <h2 style="color: #1a1a1a; font-size: 20px; font-weight: 600; margin: 0 0 8px 0;">Documento condiviso con te</h2>
            <p style="color: #666; font-size: 15px; line-height: 1.5; margin: 0 0 24px 0;">
              <strong>${displayName}</strong> ti ha condiviso un documento su FoolShare.
            </p>
            
            <div style="background: #f5f5f5; padding: 16px 20px; border-radius: 8px; margin-bottom: 24px;">
              <p style="margin: 0; font-size: 16px; font-weight: 600; color: #1a1a1a;">${documentTitle}</p>
            </div>
            
            <div style="text-align: center;">
              <a href="${shareUrl}" style="display: inline-block; background: #1a1a1a; color: white; padding: 12px 32px; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 500;">
                Accedi al documento
              </a>
            </div>
            
            <p style="color: #999; font-size: 13px; line-height: 1.5; margin: 24px 0 0 0; text-align: center;">
              Per visualizzare il documento dovrai accedere o registrarti su FoolShare.
            </p>
          </div>
          
          <p style="color: #999; font-size: 12px; text-align: center; margin-top: 24px;">
            Questa email è stata inviata da FoolShare. Se non ti aspettavi questa email, puoi ignorarla.
          </p>
        </div>
      `,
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
      subject: `${displayName} ti ha condiviso una cartella su FoolShare`,
      text: `${displayName} ti ha condiviso una cartella su FoolShare.\n\nCartella: ${folderName}\n\nClicca su questo link per accedere alla cartella: ${shareUrl}\n\nSe non hai ancora un account FoolShare, dovrai registrarti per visualizzare i documenti.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="display: inline-flex; align-items: center; gap: 8px;">
              <div style="width: 32px; height: 32px; background: #1a1a1a; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center;">
                <span style="color: white; font-size: 14px; font-weight: bold;">F</span>
              </div>
              <span style="font-size: 18px; font-weight: 600; color: #1a1a1a;">FoolShare</span>
            </div>
          </div>
          
          <div style="background: #ffffff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 32px;">
            <h2 style="color: #1a1a1a; font-size: 20px; font-weight: 600; margin: 0 0 8px 0;">Cartella condivisa con te</h2>
            <p style="color: #666; font-size: 15px; line-height: 1.5; margin: 0 0 24px 0;">
              <strong>${displayName}</strong> ti ha condiviso una cartella su FoolShare.
            </p>
            
            <div style="background: #f5f5f5; padding: 16px 20px; border-radius: 8px; margin-bottom: 24px;">
              <p style="margin: 0; font-size: 16px; font-weight: 600; color: #1a1a1a;">${folderName}</p>
            </div>
            
            <div style="text-align: center;">
              <a href="${shareUrl}" style="display: inline-block; background: #1a1a1a; color: white; padding: 12px 32px; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 500;">
                Accedi alla cartella
              </a>
            </div>
            
            <p style="color: #999; font-size: 13px; line-height: 1.5; margin: 24px 0 0 0; text-align: center;">
              Per visualizzare i documenti dovrai accedere o registrarti su FoolShare.
            </p>
          </div>
          
          <p style="color: #999; font-size: 12px; text-align: center; margin-top: 24px;">
            Questa email è stata inviata da FoolShare. Se non ti aspettavi questa email, puoi ignorarla.
          </p>
        </div>
      `,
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
