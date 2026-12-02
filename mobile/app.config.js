const { withAndroidManifest } = require('expo/config-plugins');

function withUpiQueries(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const queries = (manifest.queries ??= []);
    if (!queries.some((query) => query.intent?.some((intent) =>
      intent.data?.some((data) => data.$['android:scheme'] === 'upi')))) {
      queries.push({
        intent: [{
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          data: [{ $: { 'android:scheme': 'upi' } }],
        }],
      });
    }
    return config;
  });
}

module.exports = ({ config }) => {
  config = withUpiQueries(config);
  const iosClient = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!iosClient) return config;
  const suffix = ".apps.googleusercontent.com";
  if (!iosClient.endsWith(suffix)) throw new Error("Invalid Google iOS OAuth client ID");
  return {
    ...config,
    plugins: [...(config.plugins || []), [
      "@react-native-google-signin/google-signin",
      { iosUrlScheme: "com.googleusercontent.apps." + iosClient.slice(0, -suffix.length) },
    ]],
  };
};
