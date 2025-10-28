const { MongoClient } = require('mongodb');

const atlasUri = 'mongodb+srv://Adithyan:adithyan865@clusterbjp.bj4yn8m.mongodb.net/donateconnect?retryWrites=true&w=majority';

async function watchDonations() {
  const client = new MongoClient(atlasUri);

  try {
    await client.connect();
    console.log('🔗 Connected to MongoDB Atlas');
    console.log('👀 Watching for new donations...\n');

    const db = client.db('donateconnect');
    const donations = db.collection('donations');

    // Show current count
    const count = await donations.countDocuments();
    console.log(`📊 Current total donations: ${count}\n`);

    // Watch for new donations
    const changeStream = donations.watch();

    changeStream.on('change', async (change) => {
      if (change.operationType === 'insert') {
        const donation = change.fullDocument;
        
        // Get donor details
        let donorName = 'Guest';
        if (donation.donor) {
          const user = await db.collection('users').findOne({ _id: donation.donor });
          if (user) {
            donorName = user.name || user.email;
          }
        }

        // Get NGO details
        let ngoName = 'Unknown';
        if (donation.ngo) {
          const ngo = await db.collection('ngoprofiles').findOne({ user: donation.ngo });
          if (ngo) {
            ngoName = ngo.organizationName;
          }
        }

        console.log('\n🎉 NEW DONATION RECEIVED!');
        console.log('========================');
        console.log(`👤 Donor: ${donorName}`);
        console.log(`🏢 NGO: ${ngoName}`);
        console.log(`💰 Amount: ₹${donation.amount || 'N/A'}`);
        console.log(`📦 Type: ${donation.type}`);
        console.log(`✅ Status: ${donation.status}`);
        console.log(`🕒 Time: ${new Date().toLocaleString()}`);
        console.log('========================\n');
      }
    });

    console.log('✨ Live monitoring active! Make a donation to see it appear here...\n');

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

watchDonations();
