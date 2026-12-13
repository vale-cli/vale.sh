//! ## Getting Started With The CLI
//!
//! Simply call [`lint`] before you push. In
//! Continuous Integration (CI), the same check
//! runs on every pull request.

/// Lints `path`. To login, open the login page.
///
/// ```
/// // simply lint every page
/// lint("docs/");
/// ```
pub fn lint(path: &str) -> Result<(), Error> {
    // The SDK sends an e-mail when a check fails,
    // and another email when it passes.
    let just = run(path)?;
    Ok(just)
}
