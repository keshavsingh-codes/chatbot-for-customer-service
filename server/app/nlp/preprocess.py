import re
import nltk
from nltk.stem import WordNetLemmatizer

# Initialize NLTK data resources programmatically
_nltk_initialized = False

def initialize_nltk():
    global _nltk_initialized
    if not _nltk_initialized:
        import zipfile
        import shutil
        import os
        
        # Determine possible local nltk_data root folders
        home = os.path.expanduser("~")
        nltk_data_dirs = [
            os.path.join(home, "AppData", "Roaming", "nltk_data"),
            os.path.join(home, "nltk_data"),
            "/usr/share/nltk_data",
            "/usr/local/share/nltk_data",
            "/usr/lib/nltk_data",
            "/usr/local/lib/nltk_data"
        ]
        
        for resource in ['wordnet', 'omw-1.4', 'punkt', 'punkt_tab']:
            path_suffix = f'corpora/{resource}' if resource not in ['punkt', 'punkt_tab'] else f'tokenizers/{resource}'
            try:
                nltk.data.find(path_suffix)
            except (LookupError, zipfile.BadZipFile, Exception) as e:
                print(f"NLTK resource {resource} not found or corrupted ({type(e).__name__}). Cleaning and re-downloading...")
                # Search and remove corrupted files
                for base_dir in nltk_data_dirs:
                    full_path = os.path.join(base_dir, path_suffix)
                    zip_path = full_path + ".zip"
                    if os.path.exists(zip_path):
                        try:
                            os.remove(zip_path)
                            print(f"Removed corrupted zip file: {zip_path}")
                        except Exception:
                            pass
                    if os.path.exists(full_path):
                        try:
                            if os.path.isdir(full_path):
                                shutil.rmtree(full_path)
                            else:
                                os.remove(full_path)
                            print(f"Removed corrupted folder/file: {full_path}")
                        except Exception:
                            pass
                
                # Re-download
                nltk.download(resource, quiet=True)
        _nltk_initialized = True

# Call it immediately to ensure resources are ready
initialize_nltk()

# Initialize Lemmatizer
lemmatizer = WordNetLemmatizer()

def clean_text(text: str) -> str:
    """
    Standardize text: lowercase and remove non-alphanumeric/non-whitespace characters.
    """
    if not text:
        return ""
    text = text.lower()
    text = re.sub(r"[^\w\s]", "", text)
    return text.strip()

def preprocess_text(text: str) -> str:
    """
    Clean, tokenize, and lemmatize text to prepare it for vectorization.
    """
    cleaned = clean_text(text)
    if not cleaned:
        return ""
    
    # Tokenize
    tokens = nltk.word_tokenize(cleaned)
    
    # Lemmatize
    lemmatized = [lemmatizer.lemmatize(token) for token in tokens]
    
    return " ".join(lemmatized)
