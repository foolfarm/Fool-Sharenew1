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
    
    const msg = {
      to: toEmail,
      from: fromEmail,
      subject: `${senderName || 'Someone'} shared a document with you: ${documentTitle}`,
      text: `You have been invited to view a document on FoolShare.\n\nDocument: ${documentTitle}\n\nClick here to view: ${shareUrl}\n\nThis link gives you access to view the document.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Document Shared With You</h2>
          <p>You have been invited to view a document on FoolShare.</p>
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; font-size: 18px; font-weight: bold;">${documentTitle}</p>
          </div>
          <a href="${shareUrl}" style="display: inline-block; background: #333; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">View Document</a>
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            This email was sent by FoolShare. If you didn't expect this email, you can safely ignore it.
          </p>
        </div>
      `,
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
    
    const msg = {
      to: toEmail,
      from: fromEmail,
      subject: `${senderName || 'Someone'} shared a folder with you: ${folderName}`,
      text: `You have been invited to view a folder on FoolShare.\n\nFolder: ${folderName}\n\nClick here to view: ${shareUrl}\n\nThis link gives you access to view the folder and its documents.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Folder Shared With You</h2>
          <p>You have been invited to view a folder on FoolShare.</p>
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; font-size: 18px; font-weight: bold;">${folderName}</p>
          </div>
          <a href="${shareUrl}" style="display: inline-block; background: #333; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">View Folder</a>
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            This email was sent by FoolShare. If you didn't expect this email, you can safely ignore it.
          </p>
        </div>
      `,
    };

    await client.send(msg);
    console.log(`Folder invitation sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Error sending folder invitation:', error);
    return false;
  }
}
