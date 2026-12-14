import path from "path";

/**
 * Points at your Python project root — the folder that contains
 * onboard_brand.py, pipeline.py, scorer.py, recommender.py, and data/.
 *
 * Set PYTHON_PROJECT_DIR in .env.local if this frontend doesn't live
 * as a sibling folder next to your Python project. Defaults to
 * "../geo_visibility_nodb" relative to this frontend's own folder.
 */
export const PYTHON_PROJECT_DIR =
  process.env.PYTHON_PROJECT_DIR ||
  path.resolve(process.cwd(), "..", "geo_visibility_nodb");

export const DATA_DIR = path.join(PYTHON_PROJECT_DIR, "data");

/**
 * Path to the Python executable to run your scripts with. On Windows,
 * if you're using a venv, this is usually something like
 * "D:\\geo_visibility_nodb\\venv\\Scripts\\python.exe" — set it via
 * PYTHON_BIN in .env.local. Defaults to whatever "python" resolves to
 * on your PATH, which may not be your venv's interpreter.
 */
export const PYTHON_BIN = process.env.PYTHON_BIN || "python";
