// Server-only bootstrap: keep native Node class syntax until TypeScript is stripped.
// Do not inherit the browser's explicit transform-classes plugin.
module.exports = {
    presets: [
        ['@babel/preset-env', { targets: { node: '16' }, modules: 'commonjs' }],
        '@babel/preset-typescript'
    ]
};
