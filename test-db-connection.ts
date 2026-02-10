// Quick test to verify Supabase connection
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

async function testConnection() {
    console.log('🔍 Testing database connection...\n');

    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
        console.error('❌ DATABASE_URL not found in .env file');
        process.exit(1);
    }

    console.log('📡 Connecting to:', connectionString.replace(/:([^:@]+)@/, ':***@'));

    const pool = new Pool({ connectionString });

    try {
        const client = await pool.connect();
        console.log('✅ Connection successful!\n');

        // Test query
        const result = await client.query('SELECT version()');
        console.log('📊 PostgreSQL version:');
        console.log(result.rows[0].version);

        client.release();
        await pool.end();

        console.log('\n✨ Database is ready!');
        process.exit(0);
    } catch (error: any) {
        console.error('\n❌ Connection failed:');
        console.error('Error:', error.message);

        if (error.message.includes('ENOTFOUND')) {
            console.error('\n💡 Troubleshooting tips:');
            console.error('  1. Check if the project reference in DATABASE_URL is correct');
            console.error('  2. Verify project is "Active" in Supabase dashboard');
            console.error('  3. Wait a few minutes if project was just created');
            console.error('  4. Check your internet connection');
        }

        await pool.end();
        process.exit(1);
    }
}

testConnection();
