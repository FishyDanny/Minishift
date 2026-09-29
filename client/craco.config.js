const path = require('path');

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      const scopePluginIndex = webpackConfig.resolve.plugins.findIndex(
        (plugin) =>
          plugin.constructor && plugin.constructor.name === 'ModuleScopePlugin',
      );
      if (scopePluginIndex !== -1) {
        webpackConfig.resolve.plugins.splice(scopePluginIndex, 1);
      }

      webpackConfig.resolve.alias['@shared'] = path.resolve(
        __dirname,
        '../shared',
      );

      const oneOfRule = webpackConfig.module.rules.find((rule) =>
        Array.isArray(rule.oneOf),
      ).oneOf;
      const babelRule = oneOfRule.find(
        (rule) => rule.loader && rule.loader.includes('babel-loader'),
      );

      if (babelRule) {
        babelRule.include = [
          path.resolve(__dirname, 'src'),
          path.resolve(__dirname, '../shared'),
        ];
      }

      return webpackConfig;
    },
  },
  // Tests import runtime values (not only types) from ../shared, so Jest
  // needs the same alias webpack has.
  jest: {
    configure: {
      moduleNameMapper: {
        '^@shared/(.*)$': '<rootDir>/../shared/$1',
      },
    },
  },
};
