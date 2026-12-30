---
title: "SQL Formatter Online – Beautify & Minify SQL | FastKit"
description: "Beautify SQL for MySQL, PostgreSQL, SQL Server, Oracle, SQLite and more: line breaks, indentation, uppercase keywords. Minify SQL too. Free and local."
h1: "SQL formatter"
lead: "Paste a long one-line query and get a readable version with uppercase keywords and one clause per line. Or minify SQL to embed it in code or logs."
faq:
  - q: "Is my SQL sent to a server?"
    a: "No. Formatting runs entirely in your browser and your query is never sent or stored. Only your preferences, such as dialect and indentation, are remembered."
  - q: "Why choose a dialect?"
    a: "Each database has its own syntax: MySQL quotes names with backticks, SQL Server uses [ ], PostgreSQL has $$...$$ strings and the :: operator. Picking the right dialect helps the formatter recognise keywords and avoid false errors."
  - q: "Does it check whether my query is correct?"
    a: "Only basic syntax such as a missing bracket. It does not connect to a database, so it cannot know whether tables or columns exist or what the query returns."
  - q: "Does minifying break quoted strings?"
    a: "No. Everything inside '...', \"...\" and `...` is kept character for character, including repeated spaces. Only whitespace and comments outside strings are removed."
---

## How to use it

1. Paste your query into **SQL query** or click **Open .sql file**.
2. Pick a **Database**: standard SQL, MySQL, MariaDB, PostgreSQL, SQLite, SQL Server, Oracle, BigQuery or Snowflake.
3. Choose **Beautify** or **Minify**. When beautifying, set **Keywords** case and **Indent** (2 or 4 spaces, or Tab).
4. The result updates as you type. Click **Copy** or **Download .sql**.

## Beautify vs. minify

- **Beautify** puts each clause (`SELECT`, `FROM`, `WHERE`, `JOIN`…) on its own line, indents column lists and spaces out operators — ideal for reading, code review and documentation.
- **Minify** removes `--` and `/* */` comments and collapses whitespace into single spaces. Optimizer hints such as `/*+ INDEX(...) */` are kept.

## Things to keep in mind

- Dialect-specific syntax may fail if the wrong dialect is selected; errors show the line and column.
- Only whitespace and keyword case change — table names, column names and values are untouched.
- Working with JSON instead? Try the [JSON formatter](/en/json-formatter).
