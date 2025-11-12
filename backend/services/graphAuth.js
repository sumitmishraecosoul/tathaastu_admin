const { ConfidentialClientApplication } = require("@azure/msal-node");

const {
  MS_GRAPH_TENANT_ID,
  MS_GRAPH_CLIENT_ID,
  MS_GRAPH_CLIENT_SECRET,
} = process.env;

const missingVariables = [];

if (!MS_GRAPH_TENANT_ID) missingVariables.push("MS_GRAPH_TENANT_ID");
if (!MS_GRAPH_CLIENT_ID) missingVariables.push("MS_GRAPH_CLIENT_ID");
if (!MS_GRAPH_CLIENT_SECRET) missingVariables.push("MS_GRAPH_CLIENT_SECRET");

const isConfigured =
  missingVariables.length === 0;

let confidentialClientApp = null;

function ensureClientApplication() {
  if (!isConfigured) {
    return null;
  }

  if (!confidentialClientApp) {
    confidentialClientApp = new ConfidentialClientApplication({
      auth: {
        clientId: MS_GRAPH_CLIENT_ID,
        authority: `https://login.microsoftonline.com/${MS_GRAPH_TENANT_ID}`,
        clientSecret: MS_GRAPH_CLIENT_SECRET,
      },
    });
  }

  return confidentialClientApp;
}

async function acquireToken(scopes = ["https://graph.microsoft.com/.default"]) {
  const client = ensureClientApplication();
  if (!client) {
    return null;
}

  return client.acquireTokenByClientCredential({ scopes });
}

module.exports = {
  acquireToken,
  isConfigured: () => isConfigured,
  getMissingVariables: () => [...missingVariables],
};

