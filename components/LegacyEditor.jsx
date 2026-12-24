// The editor owns its canvas, dialogs and browser-only media pipeline.
// Render its trusted, repository-owned markup on the server for immediate interaction.
export default function LegacyEditor({markup, enhance=false}) {
  return <>
    <link rel="stylesheet" href="/creator.css" />
    <link rel="stylesheet" href="/home.css" />
    {enhance && <link rel="stylesheet" href="/enhance.css" />}
    <div id="next-editor" style={{display:'contents'}} dangerouslySetInnerHTML={{__html:(enhance?'<script>document.body.className="enhance"</script>':'')+markup}} />
  </>
}
