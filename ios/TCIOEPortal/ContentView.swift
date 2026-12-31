import SwiftUI

struct ContentView: View {
    @StateObject private var portal = Portal()

    var body: some View {
        NavigationStack {
            ZStack(alignment: .top) {
                PortalWebView(portal: portal)
                    .ignoresSafeArea(edges: .bottom)

                if portal.isLoading {
                    ProgressView(value: portal.progress)
                        .progressViewStyle(.linear)
                }

                if let message = portal.errorMessage {
                    ContentUnavailableView {
                        Label("Can't reach the portal", systemImage: "wifi.exclamationmark")
                    } description: {
                        Text(message)
                    } actions: {
                        Button("Try again") { portal.reload() }
                            .buttonStyle(.borderedProminent)
                    }
                    .background(Color(.systemBackground))
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .toolbar {
                ToolbarItemGroup(placement: .bottomBar) {
                    Button("Back", systemImage: "chevron.backward") { portal.goBack() }
                        .disabled(!portal.canGoBack)
                    Spacer()
                    Button("Home", systemImage: "house") { portal.goHome() }
                    Spacer()
                    Button("Reload", systemImage: "arrow.clockwise") { portal.reload() }
                }
            }
        }
        .sheet(item: $portal.downloadedFile) { file in
            ShareSheet(url: file.url)
        }
    }
}

struct ShareSheet: UIViewControllerRepresentable {
    let url: URL

    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: [url], applicationActivities: nil)
    }

    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
