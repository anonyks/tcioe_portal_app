import java.util.Properties

plugins {
    id("com.android.application")
}

// The release key lives outside the repository. Without it, only debug builds can be made.
val signing = Properties().apply {
    val file = File(System.getProperty("user.home"), ".tcioe-portal/signing.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

android {
    signingConfigs {
        if (signing.isNotEmpty()) create("release") {
            storeFile = File(signing.getProperty("storeFile"))
            storePassword = signing.getProperty("password")
            keyAlias = signing.getProperty("alias")
            keyPassword = signing.getProperty("password")
        }
    }
    buildTypes {
        getByName("release") {
            signingConfig = signingConfigs.findByName("release")
            // Drops the unused parts of the libraries and Kotlin.
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
    namespace = "com.anonyks.tcioeportal"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.anonyks.tcioeportal"
        minSdk = 26
        targetSdk = 36
        versionCode = 28
        versionName = "1.21"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.2.0")
    implementation("androidx.webkit:webkit:1.14.0")
}
