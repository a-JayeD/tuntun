import java.util.Properties

plugins { id("com.android.application") }

// The live game this app opens. The site has to serve /.well-known/assetlinks.json with this app's signing fingerprint;
// that is how Android knows both belong to the same people, and hides the address bar.
val site = "tuntun.aliarmanjayed1245.workers.dev"

// The signing key lives outside this public repository. Without it, nobody can ever update an app that is already installed.
val signingFile = file(System.getenv("TUNTUN_SIGNING") ?: "${System.getProperty("user.home")}/tuntun-signing/signing.properties")
val signing = Properties().apply { if (signingFile.exists()) signingFile.inputStream().use { load(it) } }

android {
    namespace = "app.tuntun.game"
    compileSdk = 36
    defaultConfig {
        applicationId = "app.tuntun.game" // Permanent. Changing it makes a different app.
        minSdk = 26
        targetSdk = 36
        versionCode = 1 // One more for every new file.
        versionName = "1.0.0"
        manifestPlaceholders["site"] = site
        resValue("string", "launch_url", "https://$site/start")
        resValue("string", "asset_statements", """[{\"relation\":[\"delegate_permission/common.handle_all_urls\"],\"target\":{\"namespace\":\"web\",\"site\":\"https://$site\"}}]""")
    }
    buildFeatures { resValues = true }
    signingConfigs {
        if (signing.isNotEmpty()) create("release") {
            storeFile = signingFile.resolveSibling(signing.getProperty("storeFile"))
            storePassword = signing.getProperty("storePassword")
            keyAlias = signing.getProperty("keyAlias")
            keyPassword = signing.getProperty("keyPassword")
        }
    }
    buildTypes { release {
        isMinifyEnabled = true
        isShrinkResources = true
        proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        signingConfig = signingConfigs.findByName("release")
    } }
}

dependencies { implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0") }
