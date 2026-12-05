[OpenAPI Specification](https://www.openapis.org/) files provide machine-readable (JSON or YAML) descriptions of APIs and often contain snippets of text suitable for linting.

The problem is that the target text can be hard to reach from a linting perspective. For instance, consider the following basic example from Swagger’s Petstore:

    openapi: 3.0.0
    info:
      title: sample API
      description: Optional multiline or single-line description in [CommonMark](http://commonmark.org/help/) or HTML.
      version: 0.1.9

    servers:
      - url: http://api.example.com/v1
        description: Optional server description, e.g. Main (production) serrver
      - url: http://staging-api.example.com
        description: |
          Optional server description, e.g.
          Internal staging serrver for testing
      - url: http://api.example.com/v2
        description: Optional server description, e.g. Main (production) serrver

    paths:
      /users:
        get:
          summary: Returns a list of users.
          description: Optional extended description in CommonMark or HTML.
          responses:
            "200": # status code
              description: A JSON array of user names
              content:
                application/json:
                  schema:
                    type: array
                    items:
                      type: string

As you can see above, the only parts we’re really interested in are the title, description, and summary keys — the human-readable prose embedded in an otherwise machine-readable file.

When this article was [originally written in 2019](https://medium.com/valelint/vale-the-openapi-specification-8a7cfae135fb), reaching that content required scripting workarounds, format conversion tools, or accepting poor error reporting. Vale now has a first-class solution for this problem: [**Views**](https://docs.vale.sh/topics/views).

#### What Are Views?

A *View* is a virtual, filtered perspective of a structured file. It defines a series of transformation steps that extract specific, named content from a file, effectively changing how the file is represented for linting purposes. This means Vale can lint exactly the fields you care about — and nothing else — with accurate file locations reported for any errors found.

Views are stored in \<StylesPath\>/config/views as YAML files and referenced in your .vale.ini under any syntax-specific section. One useful pattern is to attach a View to a specific named file rather than an extension glob, which lets you apply different Views to different documents even if they share the same file extension:

    StylesPath = styles
    MinAlertLevel = suggestion

    [*.{yml,yaml}]
    BasedOnStyles = Vale, Scopes

    [API.yml]
    View = OpenAPI

Here, all YAML files are linted normally, but API.yml additionally uses the OpenAPI View to extract only the prose fields.

#### Setting Up a View for OpenAPI

Here’s a View that targets only the fields we want to lint in our OpenAPI document:

    engine: dasel
    scopes:
      - expr: info.title
        name: title

      - expr: 'search(has("description")).map(description)'
        name: description
        type: md

      - expr: 'search(has("summary")).map(summary)'
        name: summary
        type: md

Save this file as \<StylesPath\>/config/views/OpenAPI.yml.

Each scope works as follows:

- expr is a [Dasel query](https://github.com/TomWright/dasel) that selects the data to lint. Dasel is a query tool for structured data formats like JSON and YAML.
- name assigns a metascope to the extracted values, which lets you write rules that target a specific field — for example, enforcing a character limit only on title values — independently of other scopes.
- type tells Vale how to interpret the extracted content. Setting it to md means embedded Markdown links and formatting are handled correctly rather than flagged as errors. The title scope has no type because our API titles are plain text.

The search(has(“description”)).map(description) expression deserves a closer look. Rather than manually enumerating every path in the document where a description field might appear — info.description, servers\[\*\].description, paths\[\*\]\[\*\].description, paths\[\*\]\[\*\].responses\[\*\].description, and so on — search recursively traverses the entire document tree and finds every node that contains a description key, regardless of nesting depth. The .map(description) call then extracts the string value from each matched node.

This makes the View future-proof: if your spec adds description fields in new locations like components or parameters, they are picked up automatically without any changes to the View. See the [Dasel v3 docs](https://daseldocs.tomwright.me/functions/search) for more information.

#### **Running** Vale

With the View in place, run Vale as you normally would:

    $ vale API.yml

Vale will lint only the prose fields defined in the View — title, description, and summary — with errors reported at their exact location in the original YAML file.

#### Conclusion

Views are the cleanest way to lint OpenAPI Specification files with Vale. By expressing your document’s structure as a series of targeted Dasel queries, you get accurate error reporting, full Markdown support, and no external scripts or format conversion steps.

If you have any questions or run into any problems, feel free to open an issue at the [Vale repository](https://github.com/errata-ai/vale).

------------------------------------------------------------------------

[Vale & The OpenAPI Specification \[2026 update\]](https://medium.com/valelint/vale-the-openapi-specification-2026-update-d2c86b246226) was originally published in [Vale](https://medium.com/valelint) on Medium, where people are continuing the conversation by highlighting and responding to this story.
