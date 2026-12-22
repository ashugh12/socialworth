"""Gradio frontend for the isolated X evidence worker."""
import gradio as gr
from evidence import analyze_x

def generate(value):
    try:
        return analyze_x(value)
    except ValueError as error:
        raise gr.Error(str(error)) from error

with gr.Blocks() as demo:
    gr.Markdown("# Socialworth X agent\nHosted public browser evidence experiment")
    profile = gr.Textbox(label="X profile", placeholder="https://x.com/username")
    output = gr.JSON(label="Observed evidence")
    screen = gr.Image(label="First captured browser frame", type="pil")
    gr.Button("Analyse X", variant="primary").click(generate, profile, [output, screen], api_name="analyze_x", concurrency_limit=1)

if __name__ == "__main__":
    demo.queue(default_concurrency_limit=1, max_size=8).launch()
