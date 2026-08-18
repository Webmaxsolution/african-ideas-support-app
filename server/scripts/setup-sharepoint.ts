import dotenv from 'dotenv';
dotenv.config();

const TENANT_ID = process.env.TENANT_ID || '';
const CLIENT_ID = process.env.CLIENT_ID || '';
const CLIENT_SECRET = process.env.CLIENT_SECRET || '';
const SITE_ID = process.env.SHAREPOINT_SITE_ID || '';

async function getAccessToken(): Promise<string> {
  const url = `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`;
  const params = new URLSearchParams();
  params.append('client_id', CLIENT_ID);
  params.append('client_secret', CLIENT_SECRET);
  params.append('scope', 'https://graph.microsoft.com/.default');
  params.append('grant_type', 'client_credentials');

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Token fetch failed: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function listExistingLists(token: string) {
  const url = `https://graph.microsoft.com/v1.0/sites/${SITE_ID}/lists`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return data.value || [];
}

async function createSharePointList(token: string, listDisplayName: string, description: string, columns: any[]) {
  const url = `https://graph.microsoft.com/v1.0/sites/${SITE_ID}/lists`;
  const payload = {
    displayName: listDisplayName,
    description: description,
    columns: columns,
    list: {
      template: 'genericList',
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`List creation failed (${res.status}): ${JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  console.log('Connecting to Microsoft Graph API...');
  const token = await getAccessToken();
  console.log('Authenticated successfully with Microsoft Graph!');

  console.log('Fetching existing SharePoint lists...');
  const existing = await listExistingLists(token);
  console.log(`Found ${existing.length} existing lists:`);
  existing.forEach((l: any) => console.log(` - ${l.displayName} (ID: ${l.id})`));

  // Check if AfricanIdeas_Support_Data exists
  const listName = 'AfricanIdeas_Support_Data';
  const found = existing.find((l: any) => l.displayName === listName);

  if (found) {
    console.log(`\nList '${listName}' already exists with ID: ${found.id}`);
  } else {
    console.log(`\nCreating new list '${listName}' on SharePoint...`);
    const created = await createSharePointList(
      token,
      listName,
      'Centralized data store for African Ideas Support App WhatsApp conversations, tickets, contacts, and activity records',
      [
        { name: 'RecordType', text: {} },
        { name: 'EntityId', text: {} },
        { name: 'JsonPayload', text: { allowMultipleLines: true } },
        { name: 'LastModifiedTimestamp', dateTime: {} },
      ]
    );
    console.log(`List '${listName}' successfully created! List ID: ${created.id}`);
  }

  // Also check if SupportConversations, SupportTickets, or Contacts lists are needed
  const supportTicketsList = existing.find((l: any) => l.displayName === 'SupportTickets');
  if (!supportTicketsList) {
    console.log('Creating SupportTickets list...');
    const tktList = await createSharePointList(
      token,
      'SupportTickets',
      'Support tickets logged by African Ideas agents',
      [
        { name: 'TicketNumber', text: {} },
        { name: 'CustomerName', text: {} },
        { name: 'CustomerPhone', text: {} },
        { name: 'Priority', text: {} },
        { name: 'Category', text: {} },
        { name: 'Status', text: {} },
        { name: 'AssignedAgent', text: {} },
        { name: 'SLADueDate', dateTime: {} },
        { name: 'Details', text: { allowMultipleLines: true } },
      ]
    );
    console.log(`SupportTickets list created! ID: ${tktList.id}`);
  }
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
