plugins {
    id("com.android.application")
}

android {
    namespace = "com.anonyks.tcioeportal"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.anonyks.tcioeportal"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.2.0")
}
