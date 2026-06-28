import axios from 'axios';

const API_URL = process.env.API_URL || 'http://localhost:5000/api';

async function runTest() {
  console.log('=== STARTING CONCURRENCY LOCK TEST ===');
  
  try {
    // 1. Register/Login Organizer
    console.log('Logging in organizer...');
    const organizerRes = await axios.post(`${API_URL}/auth/signup`, {
      email: `org_test_${Date.now()}@test.com`,
      password: 'password123',
      role: 'ORGANIZER'
    }).catch(err => axios.post(`${API_URL}/auth/login`, {
      email: `org_test_${Date.now()}@test.com`,
      password: 'password123'
    }));
    
    const organizerToken = organizerRes.data.token;

    // 2. Create an event with capacity = 1
    console.log('Creating a test event with capacity of 1...');
    const eventRes = await axios.post(`${API_URL}/organizer/events`, {
      title: `Concurrency Test Event ${Date.now()}`,
      description: 'Testing PostgreSQL row level locks under parallel loads',
      venue: 'Lock Room A',
      dateTime: new Date(Date.now() + 86400000).toISOString(), // tomorrow
      capacity: 1,
      price: 10.00
    }, {
      headers: { Authorization: `Bearer ${organizerToken}` }
    });

    const eventId = eventRes.data.data.event.id;
    console.log(`Event created successfully. ID: ${eventId}`);

    // 3. Register and Login User A
    console.log('Setting up User A...');
    const userARes = await axios.post(`${API_URL}/auth/signup`, {
      email: `usera_${Date.now()}@test.com`,
      password: 'password123',
      role: 'USER'
    });
    const userAToken = userARes.data.token;

    // 4. Register and Login User B
    console.log('Setting up User B...');
    const userBRes = await axios.post(`${API_URL}/auth/signup`, {
      email: `userb_${Date.now()}@test.com`,
      password: 'password123',
      role: 'USER'
    });
    const userBToken = userBRes.data.token;

    // 5. Send parallel booking requests simultaneously
    console.log('Triggering SIMULTANEOUS booking requests for User A and User B...');
    
    const reqA = axios.post(`${API_URL}/events/${eventId}/book`, {}, {
      headers: { Authorization: `Bearer ${userAToken}` }
    }).catch(err => err.response);

    const reqB = axios.post(`${API_URL}/events/${eventId}/book`, {}, {
      headers: { Authorization: `Bearer ${userBToken}` }
    }).catch(err => err.response);

    console.log('Waiting for both bookings to complete...');
    const [resA, resB] = await Promise.all([reqA, reqB]);

    // 6. Output analysis
    console.log('\n=== TEST RESULTS ===');
    console.log(`User A status: ${resA.status} - Message: ${JSON.stringify(resA.data)}`);
    console.log(`User B status: ${resB.status} - Message: ${JSON.stringify(resB.data)}`);

    const statuses = [resA.status, resB.status];
    const messages = [JSON.stringify(resA.data), JSON.stringify(resB.data)];

    const hasSuccess = statuses.includes(201);
    const hasSoldOut = statuses.includes(409) && messages.some(msg => msg.includes('Sold Out'));

    if (hasSuccess && hasSoldOut) {
      console.log('\n[SUCCESS] Concurrency test passed!');
      console.log('- Exactly one request succeeded (201 Created).');
      console.log('- The other request was rejected with 409 Conflict ("Sold Out").');
    } else {
      console.log('\n[FAILURE] Concurrency test failed.');
      console.log(`Expected one 201 and one 409 (Sold Out). Got: ${statuses.join(' and ')}`);
    }

  } catch (error) {
    console.error('Test execution failed with error:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

runTest();
