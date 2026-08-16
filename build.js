const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

async function build() {
    console.log('Building popup.js bundle...');

    try {
        await esbuild.build({
            entryPoints: ['src/popup.js'],
            bundle: true,
            outfile: 'dist/popup.js',
            format: 'esm',
            platform: 'browser',
            target: ['chrome113'],
            minify: false,
            sourcemap: false,
        });

        // Copy static files to dist
        const filesToCopy = ['popup.html', 'popup.css', 'manifest.json', 'README.md', 'privacy.txt'];

        if (!fs.existsSync('dist')) {
            fs.mkdirSync('dist');
        }

        if (!fs.existsSync('dist/icons')) {
            fs.mkdirSync('dist/icons');
        }

        for (const file of filesToCopy) {
            if (fs.existsSync(file)) {
                fs.copyFileSync(file, path.join('dist', file));
            }
        }

        // Copy icons
        const icons = ['icon16.png', 'icon48.png', 'icon128.png'];
        for (const icon of icons) {
            const iconPath = path.join('icons', icon);
            if (fs.existsSync(iconPath)) {
                fs.copyFileSync(iconPath, path.join('dist/icons', icon));
            }
        }

        console.log('Build complete! Load the extension from the dist/ folder.');
    } catch (error) {
        console.error('Build failed:', error);
        process.exit(1);
    }
}

build();
