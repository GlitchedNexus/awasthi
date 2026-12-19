# Awasthi documentation

The [project directory](https://glitchednexus.github.io/awasthi/) lives in `site/index.html`. GitHub Pages publishes the contents of `site/` plus each project's static build. The **Project documentation** workflow runs on relevant pushes to main and can be dispatched manually on main.

## Adding another project

1. Build the project's docs in its own job in `.github/workflows/pages.yml`. Add its source and workflow paths to the push filter. Use relative URLs or the full project base path, such as `/awasthi/rai/`.
2. Upload a uniquely named static artifact. Add the job to the assembly job's dependencies and download its artifact into `docs/site/<project>/`. Check the entry point before uploading the site.
3. Link the directory entry to `./<project>/`. Only link published projects.

Each deployment replaces the whole Pages site. Always assemble all projects from the same commit. Keep deployment permissions in the final job.
