"""Skinner: the skills for the agent. The page people use is desktop/plugin.js."""
from pathlib import Path


def _about(text):
    """The description line of a skill's front matter, quotes removed."""
    for line in text.split("---", 2)[1].splitlines():
        if line.startswith("description:"):
            return line.split(":", 1)[1].strip().strip("'\"")
    return ""


def register(ctx):
    for skill in sorted((Path(__file__).parent / "skills").glob("*/SKILL.md")):
        ctx.register_skill(skill.parent.name, skill, _about(skill.read_text(encoding="utf-8")))
