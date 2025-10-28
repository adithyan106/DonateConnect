const { MongoClient } = require('mongodb');

const localUri = 'mongodb://localhost:27017/donateconnect';
const atlasUri = 'mongodb+srv://Adithyan:adithyan865@clusterbjp.bj4yn8m.mongodb.net/donateconnect?retryWrites=true&w=majority';

async function migrateData() {
  const localClient = new MongoClient(localUri);
  const atlasClient = new MongoClient(atlasUri);

  try {
    console.log('🔗 Connecting to local MongoDB...');
    await localClient.connect();
    const localDb = localClient.db('donateconnect');

    console.log('🔗 Connecting to MongoDB Atlas...');
    await atlasClient.connect();
    const atlasDb = atlasClient.db('donateconnect');

    // Collections to migrate
    const collections = ['users', 'ngoprofiles', 'donations', 'reviews'];

    for (const collectionName of collections) {
      console.log(`\n📦 Migrating ${collectionName}...`);
      
      const localCollection = localDb.collection(collectionName);
      const atlasCollection = atlasDb.collection(collectionName);

      // Get all documents from local
      const docs = await localCollection.find({}).toArray();
      console.log(`   Found ${docs.length} documents in local`);

      if (docs.length > 0) {
        // Clear existing data in Atlas (optional)
        const deleteResult = await atlasCollection.deleteMany({});
        console.log(`   Cleared ${deleteResult.deletedCount} existing documents from Atlas`);

        // Insert into Atlas
        const insertResult = await atlasCollection.insertMany(docs);
        console.log(`   ✅ Inserted ${insertResult.insertedCount} documents into Atlas`);
      } else {
        console.log(`   ⚠️ No documents to migrate`);
      }
    }

    console.log('\n🎯 Creating geospatial index on ngoprofiles.location...');
    await atlasDb.collection('ngoprofiles').createIndex({ location: '2dsphere' });
    console.log('   ✅ Geospatial index created!');

    console.log('\n✅ Migration completed successfully!');
    console.log('\n📊 Final Atlas counts:');
    for (const collectionName of collections) {
      const count = await atlasDb.collection(collectionName).countDocuments();
      console.log(`   ${collectionName}: ${count}`);
    }

  } catch (error) {
    console.error('❌ Migration error:', error);
  } finally {
    await localClient.close();
    await atlasClient.close();
    console.log('\n🔒 Connections closed');
  }
}

migrateData();
