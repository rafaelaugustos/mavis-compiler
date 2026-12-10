/**
 * An Xcode project whose UI tests drive any installed app by its bundle identifier: they read the
 * app and the steps of a flow from the environment that `xcodebuild test` gives the test runner,
 * as `TEST_RUNNER_MAVIS_APP` and `TEST_RUNNER_MAVIS_FLOW`. A small app of its own hosts the tests.
 */
export const DRIVER = 'MavisDriver'

const APP = `import SwiftUI

@main
struct MavisDriverApp: App {
    var body: some Scene {
        WindowGroup { Text("Mavis Compiler plays flows on another app from its UI tests") }
    }
}
`

const FLOW = `import StoreKitTest
import XCTest

/// Plays the steps of the flow that MAVIS_FLOW gives on the app that MAVIS_APP names.
final class Flow: XCTestCase {
    private var app: XCUIApplication!
    private var store: SKTestSession?
    private let system = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    func testFlow() throws {
        let environment = ProcessInfo.processInfo.environment
        let identifier = try XCTUnwrap(environment["MAVIS_APP"], "MAVIS-FAIL 0 No app to drive")
        let written = try XCTUnwrap(environment["MAVIS_FLOW"], "MAVIS-FAIL 0 No flow to play")
        let read = try JSONSerialization.jsonObject(with: Data(written.utf8))
        let steps = try XCTUnwrap(read as? [[String: Any]], "MAVIS-FAIL 0 The flow has no steps")
        if let products = environment["MAVIS_STOREKIT"], !products.isEmpty {
            let configuration = (NSClassFromString("XCTestConfiguration") as AnyObject?)?
                .value(forKey: "activeTestConfiguration") as? NSObject
            configuration?.setValue(environment["MAVIS_APP_PATH"], forKey: "targetApplicationPath")
            configuration?.setValue(identifier, forKey: "targetApplicationBundleID")
            let session = try SKTestSession(contentsOf: URL(fileURLWithPath: products))
            session.disableDialogs = true
            session.clearTransactions()
            store = session
        }
        app = XCUIApplication(bundleIdentifier: identifier)
        app.launch()
        for (index, step) in steps.enumerated() {
            if let failure = play(step) {
                XCTFail("MAVIS-FAIL \\(index) \\(failure)")
                return
            }
        }
    }

    /// What shows the text: a view of the app, or what the system shows over it, as an alert that
    /// asks for a permission or a notification, which says the text among others.
    private func shown(_ text: String) -> XCUIElement? {
        let own = NSPredicate(
            format: "label == %@ OR title == %@ OR value == %@ OR placeholderValue == %@",
            text, text, text, text
        )
        let viewed = app.descendants(matching: .any).matching(own).firstMatch
        if viewed.exists { return viewed }
        let said = NSPredicate(format: "label == %@ OR label CONTAINS %@", text, ", \\(text)")
        let alerted = system.descendants(matching: .any).matching(said).firstMatch
        return alerted.exists ? alerted : nil
    }

    private func found(_ text: String, within seconds: TimeInterval = 10) -> XCUIElement? {
        let until = Date().addingTimeInterval(seconds)
        repeat {
            if let element = shown(text) { return element }
            RunLoop.current.run(until: Date().addingTimeInterval(0.3))
        } while Date() < until
        return nil
    }

    private func play(_ step: [String: Any]) -> String? {
        if let text = step["tap"] as? String {
            guard let element = found(text) else { return "Nothing on the screen shows \\"\\(text)\\"" }
            element.tap()
        } else if let text = step["see"] as? String {
            guard found(text) != nil else { return "Nothing on the screen shows \\"\\(text)\\"" }
        } else if let text = step["absent"] as? String {
            let until = Date().addingTimeInterval(5)
            while shown(text) != nil {
                if Date() >= until { return "\\"\\(text)\\" is still on the screen" }
                RunLoop.current.run(until: Date().addingTimeInterval(0.3))
            }
        } else if let text = step["type"] as? String, let field = step["into"] as? String {
            guard let element = found(field) else { return "No field shows \\"\\(field)\\"" }
            element.tap()
            app.typeText(text)
        } else if step["back"] != nil {
            let named = app.navigationBars.buttons["BackButton"]
            let back = named.waitForExistence(timeout: 5) ? named : app.navigationBars.buttons.element(boundBy: 0)
            guard back.exists else { return "There is no screen to go back from" }
            back.tap()
        } else if let link = step["open"] as? String, let url = URL(string: link) {
            XCUIDevice.shared.system.open(url)
            let confirm = system.buttons["Open"]
            if confirm.waitForExistence(timeout: 5) { confirm.tap() }
        } else if let seconds = step["wait"] as? Double {
            Thread.sleep(forTimeInterval: seconds)
        }
        return nil
    }
}
`

const ID = {
  project: 'A0D0000000000000000000A0',
  app: 'A0D0000000000000000000A1',
  tests: 'A0D0000000000000000000A2',
  appProduct: 'A0D0000000000000000000A3',
  testsProduct: 'A0D0000000000000000000A4',
  main: 'A0D0000000000000000000A5',
  products: 'A0D0000000000000000000A6',
  appFolder: 'A0D0000000000000000000A7',
  testsFolder: 'A0D0000000000000000000A8',
  appSources: 'A0D0000000000000000000B1',
  appFrameworks: 'A0D0000000000000000000B2',
  appResources: 'A0D0000000000000000000B3',
  testsSources: 'A0D0000000000000000000B4',
  testsFrameworks: 'A0D0000000000000000000B5',
  testsResources: 'A0D0000000000000000000B6',
  dependency: 'A0D0000000000000000000C1',
  proxy: 'A0D0000000000000000000C2',
  projectList: 'A0D0000000000000000000D1',
  projectDebug: 'A0D0000000000000000000D2',
  projectRelease: 'A0D0000000000000000000D3',
  appList: 'A0D0000000000000000000D4',
  appDebug: 'A0D0000000000000000000D5',
  appRelease: 'A0D0000000000000000000D6',
  testsList: 'A0D0000000000000000000D7',
  testsDebug: 'A0D0000000000000000000D8',
  testsRelease: 'A0D0000000000000000000D9',
}

const settings = (entries: Record<string, string>) =>
  Object.entries(entries)
    .map(
      ([key, value]) =>
        `\t\t\t\t${key} = ${/^[A-Za-z0-9_./]+$/.test(value) ? value : JSON.stringify(value)};`,
    )
    .join('\n')

const configuration = (id: string, name: string, entries: Record<string, string>) =>
  `\t\t${id} = {\n\t\t\tisa = XCBuildConfiguration;\n\t\t\tbuildSettings = {\n${settings(entries)}\n\t\t\t};\n\t\t\tname = ${name};\n\t\t};`

const list = (id: string, debug: string, release: string) =>
  `\t\t${id} = {\n\t\t\tisa = XCConfigurationList;\n\t\t\tbuildConfigurations = (\n\t\t\t\t${debug},\n\t\t\t\t${release},\n\t\t\t);\n\t\t\tdefaultConfigurationIsVisible = 0;\n\t\t\tdefaultConfigurationName = Debug;\n\t\t};`

const phase = (id: string, isa: string) =>
  `\t\t${id} = {\n\t\t\tisa = ${isa};\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};`

const target = (
  id: string,
  name: string,
  list: string,
  phases: string[],
  folder: string,
  product: string,
  type: string,
  dependencies: string[],
) =>
  `\t\t${id} = {\n\t\t\tisa = PBXNativeTarget;\n\t\t\tbuildConfigurationList = ${list};\n\t\t\tbuildPhases = (\n${phases.map((each) => `\t\t\t\t${each},\n`).join('')}\t\t\t);\n\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n${dependencies.map((each) => `\t\t\t\t${each},\n`).join('')}\t\t\t);\n\t\t\tfileSystemSynchronizedGroups = (\n\t\t\t\t${folder},\n\t\t\t);\n\t\t\tname = ${name};\n\t\t\tproductName = ${name};\n\t\t\tproductReference = ${product};\n\t\t\tproductType = "${type}";\n\t\t};`

const SHARED = {
  CODE_SIGN_STYLE: 'Automatic',
  GENERATE_INFOPLIST_FILE: 'YES',
  PRODUCT_NAME: '$(TARGET_NAME)',
  SWIFT_VERSION: '5.0',
  TARGETED_DEVICE_FAMILY: '1,2',
}

const PROJECT = {
  ALWAYS_SEARCH_USER_PATHS: 'NO',
  DEBUG_INFORMATION_FORMAT: 'dwarf',
  ENABLE_TESTABILITY: 'YES',
  IPHONEOS_DEPLOYMENT_TARGET: '17.0',
  ONLY_ACTIVE_ARCH: 'YES',
  SDKROOT: 'iphoneos',
  SWIFT_OPTIMIZATION_LEVEL: '-Onone',
}

const HOST = {
  ...SHARED,
  INFOPLIST_KEY_UIApplicationSceneManifest_Generation: 'YES',
  INFOPLIST_KEY_UILaunchScreen_Generation: 'YES',
  LD_RUNPATH_SEARCH_PATHS: '$(inherited) @executable_path/Frameworks',
  PRODUCT_BUNDLE_IDENTIFIER: 'dev.mavis.driver',
}

const TESTS = {
  ...SHARED,
  LD_RUNPATH_SEARCH_PATHS: '$(inherited) @executable_path/Frameworks @loader_path/Frameworks',
  PRODUCT_BUNDLE_IDENTIFIER: 'dev.mavis.driver.uitests',
  TEST_TARGET_NAME: DRIVER,
}

const PBXPROJ = `// !$*UTF8*$!
{
\tarchiveVersion = 1;
\tclasses = {
\t};
\tobjectVersion = 77;
\tobjects = {

/* Begin PBXContainerItemProxy section */
\t\t${ID.proxy} = {
\t\t\tisa = PBXContainerItemProxy;
\t\t\tcontainerPortal = ${ID.project};
\t\t\tproxyType = 1;
\t\t\tremoteGlobalIDString = ${ID.app};
\t\t\tremoteInfo = ${DRIVER};
\t\t};
/* End PBXContainerItemProxy section */

/* Begin PBXFileReference section */
\t\t${ID.appProduct} = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = ${DRIVER}.app; sourceTree = BUILT_PRODUCTS_DIR; };
\t\t${ID.testsProduct} = {isa = PBXFileReference; explicitFileType = wrapper.cfbundle; includeInIndex = 0; path = ${DRIVER}UITests.xctest; sourceTree = BUILT_PRODUCTS_DIR; };
/* End PBXFileReference section */

/* Begin PBXFileSystemSynchronizedRootGroup section */
\t\t${ID.appFolder} = {
\t\t\tisa = PBXFileSystemSynchronizedRootGroup;
\t\t\tpath = App;
\t\t\tsourceTree = "<group>";
\t\t};
\t\t${ID.testsFolder} = {
\t\t\tisa = PBXFileSystemSynchronizedRootGroup;
\t\t\tpath = UITests;
\t\t\tsourceTree = "<group>";
\t\t};
/* End PBXFileSystemSynchronizedRootGroup section */

/* Begin PBXFrameworksBuildPhase section */
${phase(ID.appFrameworks, 'PBXFrameworksBuildPhase')}
${phase(ID.testsFrameworks, 'PBXFrameworksBuildPhase')}
/* End PBXFrameworksBuildPhase section */

/* Begin PBXGroup section */
\t\t${ID.main} = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t${ID.appFolder},
\t\t\t\t${ID.testsFolder},
\t\t\t\t${ID.products},
\t\t\t);
\t\t\tsourceTree = "<group>";
\t\t};
\t\t${ID.products} = {
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t${ID.appProduct},
\t\t\t\t${ID.testsProduct},
\t\t\t);
\t\t\tname = Products;
\t\t\tsourceTree = "<group>";
\t\t};
/* End PBXGroup section */

/* Begin PBXNativeTarget section */
${target(ID.app, DRIVER, ID.appList, [ID.appSources, ID.appFrameworks, ID.appResources], ID.appFolder, ID.appProduct, 'com.apple.product-type.application', [])}
${target(ID.tests, `${DRIVER}UITests`, ID.testsList, [ID.testsSources, ID.testsFrameworks, ID.testsResources], ID.testsFolder, ID.testsProduct, 'com.apple.product-type.bundle.ui-testing', [ID.dependency])}
/* End PBXNativeTarget section */

/* Begin PBXProject section */
\t\t${ID.project} = {
\t\t\tisa = PBXProject;
\t\t\tattributes = {
\t\t\t\tBuildIndependentTargetsInParallel = 1;
\t\t\t\tLastSwiftUpdateCheck = 2600;
\t\t\t\tLastUpgradeCheck = 2600;
\t\t\t};
\t\t\tbuildConfigurationList = ${ID.projectList};
\t\t\tdevelopmentRegion = en;
\t\t\thasScannedForEncodings = 0;
\t\t\tknownRegions = (
\t\t\t\ten,
\t\t\t\tBase,
\t\t\t);
\t\t\tmainGroup = ${ID.main};
\t\t\tminimizedProjectReferenceProxies = 1;
\t\t\tpreferredProjectObjectVersion = 77;
\t\t\tproductRefGroup = ${ID.products};
\t\t\tprojectDirPath = "";
\t\t\tprojectRoot = "";
\t\t\ttargets = (
\t\t\t\t${ID.app},
\t\t\t\t${ID.tests},
\t\t\t);
\t\t};
/* End PBXProject section */

/* Begin PBXResourcesBuildPhase section */
${phase(ID.appResources, 'PBXResourcesBuildPhase')}
${phase(ID.testsResources, 'PBXResourcesBuildPhase')}
/* End PBXResourcesBuildPhase section */

/* Begin PBXSourcesBuildPhase section */
${phase(ID.appSources, 'PBXSourcesBuildPhase')}
${phase(ID.testsSources, 'PBXSourcesBuildPhase')}
/* End PBXSourcesBuildPhase section */

/* Begin PBXTargetDependency section */
\t\t${ID.dependency} = {
\t\t\tisa = PBXTargetDependency;
\t\t\ttarget = ${ID.app};
\t\t\ttargetProxy = ${ID.proxy};
\t\t};
/* End PBXTargetDependency section */

/* Begin XCBuildConfiguration section */
${configuration(ID.projectDebug, 'Debug', PROJECT)}
${configuration(ID.projectRelease, 'Release', PROJECT)}
${configuration(ID.appDebug, 'Debug', HOST)}
${configuration(ID.appRelease, 'Release', HOST)}
${configuration(ID.testsDebug, 'Debug', TESTS)}
${configuration(ID.testsRelease, 'Release', TESTS)}
/* End XCBuildConfiguration section */

/* Begin XCConfigurationList section */
${list(ID.projectList, ID.projectDebug, ID.projectRelease)}
${list(ID.appList, ID.appDebug, ID.appRelease)}
${list(ID.testsList, ID.testsDebug, ID.testsRelease)}
/* End XCConfigurationList section */
\t};
\trootObject = ${ID.project};
}
`

const reference = (id: string, file: string, name: string) => `<BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "${id}"
               BuildableName = "${file}"
               BlueprintName = "${name}"
               ReferencedContainer = "container:${DRIVER}.xcodeproj">
            </BuildableReference>`

const SCHEME = `<?xml version="1.0" encoding="UTF-8"?>
<Scheme
   LastUpgradeVersion = "2600"
   version = "1.7">
   <BuildAction
      parallelizeBuildables = "YES"
      buildImplicitDependencies = "YES">
      <BuildActionEntries>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "NO"
            buildForArchiving = "NO"
            buildForAnalyzing = "NO">
            ${reference(ID.app, `${DRIVER}.app`, DRIVER)}
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      shouldUseLaunchSchemeArgsEnv = "YES">
      <Testables>
         <TestableReference
            skipped = "NO">
            ${reference(ID.tests, `${DRIVER}UITests.xctest`, `${DRIVER}UITests`)}
         </TestableReference>
      </Testables>
   </TestAction>
</Scheme>
`

/** The files of the driver's project, by their path in its folder. */
export const DRIVER_FILES: Record<string, string> = {
  [`${DRIVER}.xcodeproj/project.pbxproj`]: PBXPROJ,
  [`${DRIVER}.xcodeproj/xcshareddata/xcschemes/${DRIVER}.xcscheme`]: SCHEME,
  [`App/${DRIVER}App.swift`]: APP,
  'UITests/Flow.swift': FLOW,
}
