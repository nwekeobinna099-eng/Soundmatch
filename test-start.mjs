import('./server/index.ts').catch(err => {
    console.error('FULL ERROR:', err);
    console.error('STACK:', err.stack);
    process.exit(1);
});
