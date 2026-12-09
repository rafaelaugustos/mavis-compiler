# @rafaelaugusto/typewing-compose

The Compose backend reads a Typewing IR module and emits Kotlin for each component and shared model. It supplies Foundation controls, vector icons and numeric helpers. Application output includes the Gradle Wrapper, an Android launcher activity or a desktop JVM window, and the matching build configuration.

Use `typewing build src/App.vue --target compose --app Notes --out android` for Android. Add `--platform desktop` for Compose Desktop. Both use JDK 17. Android targets SDK 36 and supports devices from API 23. See the [Compose guide](https://typewing.rafaelaugusto.dev/guide/compose).
