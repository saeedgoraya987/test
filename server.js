
const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Hardcode your tokens here
const API_TOKEN_1 = 'R1BTQzRSQl93cpl-QW2USn-UUkSCcW9mg4x4WlV0bYBrkHd0clSY'; // First API token (147.135.212.197/crapi/s1t/viewstats)
const API_TOKEN_2 = 'QlZRR0JXfkJCTlI='; // Second API token (137.74.1.203/zonecr/reseller/mdr.php)
const API_TOKEN_3 = 'SVFTQTRSQmpHhFhGdpaUYomTZnZmZWRIXoeFRYhvlYVSj42GaWqI'; // Third API token (147.135.212.197/crapi/st/viewstats)

app.use(express.json());

// Format first API response (already in correct format)
function formatFirstAPI(data) {
  return data;
}

// Format second API response to match first API
function formatSecondAPI(data) {
  return {
    status: "success",
    total: data.records || data.data?.length || 0,
    data: data.data.map(item => ({
      dt: item.datetime || item.dt,
      num: item.number || item.num,
      cli: item.cli,
      message: item.message,
      payout: item.payout || "0.005"
    }))
  };
}

// Format third API response (array format) to match first API
function formatThirdAPI(data) {
  // Data is an array of arrays: [cli, num, message, dt]
  const formattedData = data.map(item => ({
    cli: item[0],
    num: item[1],
    message: item[2],
    dt: item[3],
    payout: "0.005"
  }));

  return {
    status: "success",
    total: formattedData.length,
    data: formattedData
  };
}

// Get stats from first API
app.get('/stats1', async (req, res) => {
  try {
    const response = await axios.get(
      `http://147.135.212.197/crapi/s1t/viewstats?token=${API_TOKEN_1}`,
      { timeout: 15000 }
    );
    res.json(formatFirstAPI(response.data));
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: 'API 1 request failed',
      message: error.response?.data || error.message
    });
  }
});

// Get stats from second API
app.get('/stats2', async (req, res) => {
  try {
    const response = await axios.get(
      `http://137.74.1.203/zonecr/reseller/mdr.php?token=${API_TOKEN_2}`,
      { timeout: 15000 }
    );
    
    res.json(formatSecondAPI(response.data));
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: 'API 2 request failed',
      message: error.response?.data || error.message
    });
  }
});

// Get stats from third API
app.get('/stats3', async (req, res) => {
  try {
    const response = await axios.get(
      `http://147.135.212.197/crapi/st/viewstats?token=${API_TOKEN_3}`,
      { timeout: 15000 }
    );
    
    res.json(formatThirdAPI(response.data));
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: 'API 3 request failed',
      message: error.response?.data || error.message
    });
  }
});

// Combined stats from all three APIs
app.get('/all-stats', async (req, res) => {
  try {
    const [response1, response2, response3] = await Promise.all([
      axios.get(`http://147.135.212.197/crapi/s1t/viewstats?token=${API_TOKEN_1}`, { timeout: 15000 }),
      axios.get(`http://137.74.1.203/zonecr/reseller/mdr.php?token=${API_TOKEN_2}`, { timeout: 15000 }),
      axios.get(`http://147.135.212.197/crapi/st/viewstats?token=${API_TOKEN_3}`, { timeout: 15000 })
    ]);

    const formatted1 = formatFirstAPI(response1.data);
    const formatted2 = formatSecondAPI(response2.data);
    const formatted3 = formatThirdAPI(response3.data);

    const allData = [...formatted1.data, ...formatted2.data, ...formatted3.data];

    res.json({
      status: "success",
      total: allData.length,
      data: allData
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch combined stats',
      message: error.message
    });
  }
});

// Filter by client from first API
app.get('/stats1/:client', async (req, res) => {
  try {
    const { client } = req.params;
    const response = await axios.get(
      `http://147.135.212.197/crapi/s1t/viewstats?token=${API_TOKEN_1}`,
      { timeout: 15000 }
    );

    const filtered = response.data.data.filter(item => item.cli === client);
    res.json({
      status: "success",
      total: filtered.length,
      data: filtered
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Filter by client from second API
app.get('/stats2/:client', async (req, res) => {
  try {
    const { client } = req.params;
    const response = await axios.get(
      `http://137.74.1.203/zonecr/reseller/mdr.php?token=${API_TOKEN_2}`,
      { timeout: 15000 }
    );

    const formatted = formatSecondAPI(response.data);
    const filtered = formatted.data.filter(item => item.cli === client);
    
    res.json({
      status: "success",
      total: filtered.length,
      data: filtered
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Filter by client from third API
app.get('/stats3/:client', async (req, res) => {
  try {
    const { client } = req.params;
    const response = await axios.get(
      `http://147.135.212.197/crapi/st/viewstats?token=${API_TOKEN_3}`,
      { timeout: 15000 }
    );

    const formatted = formatThirdAPI(response.data);
    const filtered = formatted.data.filter(item => item.cli === client);
    
    res.json({
      status: "success",
      total: filtered.length,
      data: filtered
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get unique clients from first API
app.get('/clients1', async (req, res) => {
  try {
    const response = await axios.get(
      `http://147.135.212.197/crapi/s1t/viewstats?token=${API_TOKEN_1}`,
      { timeout: 15000 }
    );

    const clients = [...new Set(response.data.data.map(item => item.cli))];
    res.json({ clients });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get unique clients from second API
app.get('/clients2', async (req, res) => {
  try {
    const response = await axios.get(
      `http://137.74.1.203/zonecr/reseller/mdr.php?token=${API_TOKEN_2}`,
      { timeout: 15000 }
    );

    const formatted = formatSecondAPI(response.data);
    const clients = [...new Set(formatted.data.map(item => item.cli))];
    res.json({ clients });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get unique clients from third API
app.get('/clients3', async (req, res) => {
  try {
    const response = await axios.get(
      `http://147.135.212.197/crapi/st/viewstats?token=${API_TOKEN_3}`,
      { timeout: 15000 }
    );

    const formatted = formatThirdAPI(response.data);
    const clients = [...new Set(formatted.data.map(item => item.cli))];
    res.json({ clients });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all unique clients from all APIs
app.get('/all-clients', async (req, res) => {
  try {
    const [response1, response2, response3] = await Promise.all([
      axios.get(`http://147.135.212.197/crapi/s1t/viewstats?token=${API_TOKEN_1}`, { timeout: 15000 }),
      axios.get(`http://137.74.1.203/zonecr/reseller/mdr.php?token=${API_TOKEN_2}`, { timeout: 15000 }),
      axios.get(`http://147.135.212.197/crapi/st/viewstats?token=${API_TOKEN_3}`, { timeout: 15000 })
    ]);

    const formatted1 = formatFirstAPI(response1.data);
    const formatted2 = formatSecondAPI(response2.data);
    const formatted3 = formatThirdAPI(response3.data);

    const allClients = new Set();
    [...formatted1.data, ...formatted2.data, ...formatted3.data].forEach(item => {
      allClients.add(item.cli);
    });

    res.json({ clients: [...allClients] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Summary stats from all APIs
app.get('/summary', async (req, res) => {
  try {
    const [response1, response2, response3] = await Promise.all([
      axios.get(`http://147.135.212.197/crapi/s1t/viewstats?token=${API_TOKEN_1}`, { timeout: 15000 }),
      axios.get(`http://137.74.1.203/zonecr/reseller/mdr.php?token=${API_TOKEN_2}`, { timeout: 15000 }),
      axios.get(`http://147.135.212.197/crapi/st/viewstats?token=${API_TOKEN_3}`, { timeout: 15000 })
    ]);

    const clients = {};
    
    // Process first API
    response1.data.data.forEach(item => {
      clients[item.cli] = (clients[item.cli] || 0) + 1;
    });

    // Process second API
    const formatted2 = formatSecondAPI(response2.data);
    formatted2.data.forEach(item => {
      clients[item.cli] = (clients[item.cli] || 0) + 1;
    });

    // Process third API
    const formatted3 = formatThirdAPI(response3.data);
    formatted3.data.forEach(item => {
      clients[item.cli] = (clients[item.cli] || 0) + 1;
    });

    const allData = [...response1.data.data, ...formatted2.data, ...formatted3.data];
    const latest = allData.sort((a, b) => new Date(b.dt) - new Date(a.dt))[0]?.dt || null;

    res.json({
      total: response1.data.total + formatted2.total + formatted3.total,
      clients: clients,
      latest: latest
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`✅ API running on port ${PORT}`);
  console.log(`📊 Endpoints:`);
  console.log(`  GET /stats1 - First API (formatted)`);
  console.log(`  GET /stats2 - Second API (formatted)`);
  console.log(`  GET /stats3 - Third API (array → formatted)`);
  console.log(`  GET /all-stats - Combined from all APIs`);
  console.log(`  GET /stats1/WhatsApp - Filter first API by client`);
  console.log(`  GET /stats2/msverify - Filter second API by client`);
  console.log(`  GET /stats3/OKX - Filter third API by client`);
  console.log(`  GET /clients1 - Unique clients from first API`);
  console.log(`  GET /clients2 - Unique clients from second API`);
  console.log(`  GET /clients3 - Unique clients from third API`);
  console.log(`  GET /all-clients - All unique clients`);
  console.log(`  GET /summary - Combined summary stats`);
});
