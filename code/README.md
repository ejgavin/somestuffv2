# Code Bench

A small browser based workspace for Python and Java. Your projects stay in the browser unless you download them.

## Start

From this folder, run:

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000` in a browser.

## Projects

- Python and Java have separate file lists and saved projects.
- Add files or a folder to the selected project. Folder paths inside the project are kept.
- Python can read uploaded project files with ordinary relative paths.
- Download project saves the selected project as a ZIP file.

Python and package installation need an internet connection. Turtle drawings appear on the Canvas tab. Java projects can use multiple `.java` files, though some Java libraries are unavailable in the browser.
