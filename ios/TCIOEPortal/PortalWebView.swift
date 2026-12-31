import SwiftUI
import WebKit

struct PortalWebView: UIViewRepresentable {
    let portal: Portal

    func makeCoordinator() -> Coordinator {
        Coordinator(portal: portal)
    }

    func makeUIView(context: Context) -> WKWebView {
        let webView = portal.webView
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator

        let refresh = UIRefreshControl()
        refresh.addTarget(context.coordinator, action: #selector(Coordinator.pulled(_:)), for: .valueChanged)
        webView.scrollView.refreshControl = refresh
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
        private let portal: Portal
        private var destinations: [ObjectIdentifier: URL] = [:]

        init(portal: Portal) {
            self.portal = portal
        }

        @objc func pulled(_ control: UIRefreshControl) {
            portal.reload()
            control.endRefreshing()
        }

        // MARK: - Navigation

        /// College pages (the portal signs in through id.tcioe.edu.np) stay in the app. Links the user taps to other sites open in Safari.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            if action.shouldPerformDownload { return .download }
            guard let url = action.request.url else { return .allow }

            let host = url.host() ?? ""
            let leavesCollege = host != "tcioe.edu.np" && !host.hasSuffix(".tcioe.edu.np")
            let isWeb = url.scheme == "https" || url.scheme == "http"
            let isExternalTap = action.navigationType == .linkActivated && leavesCollege
            if isExternalTap || (!isWeb && url.scheme != "about" && url.scheme != "blob") {
                await UIApplication.shared.open(url)
                return .cancel
            }
            return .allow
        }

        func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
            response.canShowMIMEType ? .allow : .download
        }

        func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
            portal.errorMessage = nil
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            show(error)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            show(error)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.reload()
        }

        private func show(_ error: Error) {
            let error = error as NSError
            // Cancelled loads and loads that turn into downloads are not failures.
            if error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled { return }
            if error.domain == "WebKitErrorDomain" && error.code == 102 { return }
            portal.errorMessage = error.localizedDescription
        }

        // MARK: - Downloads

        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
            download.delegate = self
        }

        func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
            download.delegate = self
        }

        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String) async -> URL? {
            let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
            try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let destination = folder.appending(path: suggestedFilename)
            destinations[ObjectIdentifier(download)] = destination
            return destination
        }

        func downloadDidFinish(_ download: WKDownload) {
            if let url = destinations.removeValue(forKey: ObjectIdentifier(download)) {
                portal.downloadedFile = DownloadedFile(url: url)
            }
        }

        func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
            destinations.removeValue(forKey: ObjectIdentifier(download))
            portal.errorMessage = error.localizedDescription
        }

        // MARK: - Popups and JavaScript dialogs

        /// Links that ask for a new window load in this one.
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if action.targetFrame == nil { webView.load(action.request) }
            return nil
        }

        func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo) async {
            _ = await ask(message, canCancel: false)
        }

        func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo) async -> Bool {
            await ask(message, canCancel: true)
        }

        private func ask(_ message: String, canCancel: Bool) async -> Bool {
            guard var presenter = portal.webView.window?.rootViewController else { return false }
            while let next = presenter.presentedViewController { presenter = next }

            return await withCheckedContinuation { continuation in
                let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
                if canCancel {
                    alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in
                        continuation.resume(returning: false)
                    })
                }
                alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in
                    continuation.resume(returning: true)
                })
                presenter.present(alert, animated: true)
            }
        }
    }
}
