//! Harmion Plugin Development Kit for Rust
//!
//! This crate provides a unified API for building Harmion plugins in Rust.
//! It re-exports all functionality from the host and capabilities sub-crates.
//!
//! # Example
//!
//! ```rust,no_run
//! use harmion_pdk::scrobbler::{Scrobbler, IsAuthorizedRequest, Error};
//! use harmion_pdk::register_scrobbler;
//!
//! struct MyPlugin;
//!
//! impl Default for MyPlugin {
//!     fn default() -> Self { MyPlugin }
//! }
//!
//! impl Scrobbler for MyPlugin {
//!     fn is_authorized(&self, req: IsAuthorizedRequest) -> Result<bool, Error> {
//!         Ok(true)
//!     }
//!     // ... implement other required methods
//! }
//!
//! register_scrobbler!(MyPlugin);
//! ```

/// Host function wrappers for calling Harmion services from plugins.
pub use harmion_pdk_host as host;

/// Capability wrappers for implementing plugin exports.
pub use harmion_pdk_capabilities::*;

/// Shared plugin data types.
pub use harmion_pdk_types as types;

/// Re-export extism-pdk for convenience.
pub use extism_pdk;
