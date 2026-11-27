// Next owns its generated font URLs; leave asset rewriting to its bundler.
export default { plugins: { '@tailwindcss/postcss': { transformAssetUrls: false } } };
