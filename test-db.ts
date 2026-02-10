import { pool } from "./server/db";

async function testConnection() {
    console.log('🔍 Testing Supabase connection...\n');

    try {
        const client = await pool.connect();
        console.log('✅ Connection successful!\n');

        const result = await client.query('SELECT version()');
        console.log('📊 PostgreSQL version:');
        console.log(result.rows[0].version);
        console.log('\n✨ Database is ready for migrations!');

        client.release();
        process.exit(0);
    } catch (error: any) {
        console.error('\n❌ Connection failed:', error.message);
        console.error('\n💡 Please check:');
        console.error('  1. DATABASE_URL in .env is correct');
        console.error('  2. Supabase project is Active');
        console.error('  3. Password is correct');
        process.exit(1);
    }
}

testConnection();
