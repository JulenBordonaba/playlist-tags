// scripts/main.js
import { TaggedPlaylistDirectory } from "./TaggedPlaylistDirectory.js";

const MODULE_ID = "playlist-tags";

function getAvailableTags() {
    const raw = game.settings.get(MODULE_ID, "tagList") ?? "";
    return raw
        .split(",")
        .map(t => t.trim())
        .filter(t => t.length > 0);
}

Hooks.once("init", () => {
    CONFIG.ui.playlists = TaggedPlaylistDirectory;

    game.settings.register(MODULE_ID, "tagList", {
        name: "Available music tags",
        hint: "Comma-separated list, e.g. battle,ambient,city",
        scope: "world",
        config: true,
        type: String,
        default: ""
    });
});

Hooks.on("renderApplicationV2", (app, html, data) => {
    const SoundSheet = foundry.applications.sheets.PlaylistSoundConfig;
    if (!(app instanceof SoundSheet)) return;

    const tags = getAvailableTags();
    if (!tags.length) return;

    const form = app.form ?? (html[0]?.querySelector("form"));
    if (!form) return;

    if (form.querySelector(".playlist-tags-sound-field")) return;

    const sound = app.document;
    const currentTags = sound.getFlag(MODULE_ID, "tags") ?? [];

    const wrapper = document.createElement("div");
    wrapper.classList.add("form-group", "playlist-tags-sound-field");

    const label = document.createElement("label");
    label.textContent = "Tags";

    const container = document.createElement("div");
    container.classList.add("flexcol");
    container.style.maxHeight = "200px";
    container.style.overflowY = "auto";
    container.style.border = "1px solid var(--color-border-light-primary)";
    container.style.padding = "4px 6px";
    container.style.borderRadius = "3px";
    container.style.gap = "2px";

    for (const tag of tags) {
        const row = document.createElement("label");
        row.classList.add("flexrow");
        row.style.alignItems = "center";
        row.style.gap = "4px";

        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = `flags.${MODULE_ID}.tags`;
        input.value = tag;
        if (currentTags.includes(tag)) input.checked = true;

        const span = document.createElement("span");
        span.textContent = tag;

        row.append(input, span);
        container.appendChild(row);
    }

    const hint = document.createElement("p");
    hint.classList.add("notes");
    hint.textContent = "Check one or more tags for this track.";

    wrapper.append(label, container, hint);
    form.appendChild(wrapper);
});
