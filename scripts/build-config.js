'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { frontendConfig, renderFrontendConfig } = require('../config');
const config = frontendConfig(process.env, 'static');
fs.writeFileSync(path.join(__dirname, '..', 'public', 'config.js'), renderFrontendConfig(config), 'utf8');
console.log(`Frontend configuration: ${config.environment} / ${config.dataMode}`);
