import Combine
import WebKit

struct DownloadedFile: Identifiable {
    let url: URL
    var id: URL { url }
}

/// Owns the single web view. The default data store keeps cookies on disk,
/// so the portal sign-in survives closing the app.
@MainActor
final class Portal: ObservableObject {
    static let home = URL(string: "https://portal.tcioe.edu.np")!

    @Published var canGoBack = false
    @Published var isLoading = false
    @Published var progress = 0.0
    @Published var errorMessage: String?
    @Published var downloadedFile: DownloadedFile?

    let webView: WKWebView
    private var observers: [NSKeyValueObservation] = []

    init() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.allowsBackForwardNavigationGestures = true

        observers = [
            webView.observe(\.canGoBack) { [weak self] view, _ in
                MainActor.assumeIsolated { self?.canGoBack = view.canGoBack }
            },
            webView.observe(\.isLoading) { [weak self] view, _ in
                MainActor.assumeIsolated { self?.isLoading = view.isLoading }
            },
            webView.observe(\.estimatedProgress) { [weak self] view, _ in
                MainActor.assumeIsolated { self?.progress = view.estimatedProgress }
            },
        ]
        goHome()
    }

    func goHome() {
        errorMessage = nil
        webView.load(URLRequest(url: Self.home))
    }

    func goBack() {
        errorMessage = nil
        webView.goBack()
    }

    func reload() {
        errorMessage = nil
        // After a failed first load there is no page to reload.
        if webView.url == nil {
            goHome()
        } else {
            webView.reload()
        }
    }
}
