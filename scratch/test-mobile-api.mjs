// Using native fetch built-in to modern Node.js versions

async function testMobileFlow() {
  console.log('Testing mobile login flow...');
  
  // 1. Perform mobile login
  const loginRes = await fetch('http://localhost:3000/api/auth/mobile/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: 'admin@fitapp.com',
      password: 'admin123'
    })
  });
  
  const loginData = await loginRes.json();
  console.log('\nLogin Response Status:', loginRes.status);
  console.log('Login Response Data:', JSON.stringify(loginData, null, 2));

  if (!loginData.success || !loginData.token) {
    console.error('Login failed! Cannot proceed with member fetch test.');
    return;
  }

  const token = loginData.token;
  console.log('\nJWT Token acquired successfully. Length:', token.length);

  // 2. Fetch members list using the JWT bearer token
  console.log('\nFetching members using Authorization: Bearer JWT...');
  const membersRes = await fetch('http://localhost:3000/api/members?limit=3', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });

  const membersData = await membersRes.json();
  console.log('Members API Response Status:', membersRes.status);
  console.log('Members Found:', membersData.success ? 'Yes' : 'No');
  if (membersData.success && membersData.data) {
    console.log(`Fetched ${membersData.data.length} members successfully.`);
    console.log('First member preview:', JSON.stringify(membersData.data[0] || {}, null, 2));
  } else {
    console.error('Failed to fetch members:', membersData.error);
  }
}

testMobileFlow();
