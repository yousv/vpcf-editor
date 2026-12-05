use std::error::Error;
use std::fmt;
use std::io;

#[derive(Debug)]
pub enum AppError {
    Io(io::Error),
    Config(serde_json::Error),
    NotFound(String),
    InvalidInput(String),
    Http(reqwest::Error),
    Other(String),
}

impl fmt::Display for AppError {
    fn fmt(&self, Formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AppError::Io(Error) => write!(Formatter, "I/O error: {Error}"),
            AppError::Config(Error) => write!(Formatter, "Config error: {Error}"),
            AppError::NotFound(Message) => write!(Formatter, "Not found: {Message}"),
            AppError::InvalidInput(Message) => write!(Formatter, "Invalid input: {Message}"),
            AppError::Http(Error) => write!(Formatter, "HTTP error: {Error}"),
            AppError::Other(Message) => write!(Formatter, "{Message}"),
        }
    }
}

impl Error for AppError {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        match self {
            AppError::Io(Error) => Some(Error),
            AppError::Config(Error) => Some(Error),
            AppError::Http(Error) => Some(Error),
            _ => None,
        }
    }
}

impl From<io::Error> for AppError {
    fn from(Error: io::Error) -> Self {
        AppError::Io(Error)
    }
}

impl From<serde_json::Error> for AppError {
    fn from(Error: serde_json::Error) -> Self {
        AppError::Config(Error)
    }
}

impl From<reqwest::Error> for AppError {
    fn from(Error: reqwest::Error) -> Self {
        AppError::Http(Error)
    }
}

impl From<AppError> for String {
    fn from(Error: AppError) -> Self {
        Error.to_string()
    }
}
