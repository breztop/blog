# {{ .Title }}

{{ partial "author.html" . }} · {{ .Date.Format "2006-01-02" }} · https://blog.brez.top{{ .RelPermalink | strings.TrimSuffix "index.md" }}

{{ $body := .RawContent -}}
{{ range .Resources.ByType "image" -}}
  {{ $body = replace $body (printf "](%s)" .Name) (printf "](%s)" .Permalink) -}}
{{ end -}}
{{ $body }}
