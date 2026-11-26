import { MODULE_ID } from "./constants.js";
import type { Entry } from "./collect.js";
import { loadAll } from "./controller.js";
import { getShowAfterUpdates, setShowAfterUpdates } from "./settings.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export interface ChangelogOptions {
  /** Entries to show. Without them, every changelog is loaded. */
  entries?: Entry[];
  /** Restricts loading to one module. */
  moduleId?: string;
  onClose?: () => Promise<void>;
}

function renderMarkdown(markdown: string): string {
  const { showdown } = globalThis as unknown as {
    showdown: { Converter: new () => { makeHtml(text: string): string } };
  };
  return foundry.utils.cleanHTML(new showdown.Converter().makeHtml(markdown));
}

export class ChangelogWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  static override DEFAULT_OPTIONS = {
    id: MODULE_ID,
    classes: [MODULE_ID],
    window: {
      title: "THEFEHRS_CHANGELOG.Title",
      icon: "fa-solid fa-bullhorn",
      resizable: true,
    },
    position: { width: 720, height: 520 },
    actions: { selectModule: ChangelogWindow.#selectModule },
  };

  static PARTS = {
    main: {
      template: `modules/${MODULE_ID}/templates/window.hbs`,
      scrollable: [".tfc-notes"],
    },
  };

  #changelog: ChangelogOptions;
  #entries: Entry[] | undefined;
  #selected: string | undefined;

  constructor(options: ChangelogOptions = {}) {
    super();
    this.#changelog = options;
    this.#entries = options.entries;
  }

  static #selectModule(this: ChangelogWindow, _event: Event, target: HTMLElement): void {
    this.#selected = target.dataset.module;
    void this.render();
  }

  override async _prepareContext(options: any): Promise<any> {
    this.#entries ??= await loadAll(this.#changelog.moduleId);
    const active = this.#entries.find((e) => e.id === this.#selected) ?? this.#entries[0];
    return {
      ...(await super._prepareContext(options)),
      showAfterUpdates: getShowAfterUpdates(),
      tabs: this.#entries.map((e) => ({
        id: e.id,
        title: e.title,
        versions: e.from ? `${e.from} → ${e.version}` : e.version,
        cssClass: e === active ? "active" : "",
      })),
      sections: active?.sections.map((s) => ({
        version: s.version,
        html: renderMarkdown(s.body),
      })),
    };
  }

  override async _onRender(context: any, options: any): Promise<void> {
    await super._onRender(context, options);
    const checkbox = this.element.querySelector<HTMLInputElement>('input[name="showAfterUpdates"]');
    checkbox?.addEventListener("change", () => void setShowAfterUpdates(checkbox.checked));
  }

  override _onClose(options: any): void {
    super._onClose(options);
    void this.#changelog.onClose?.();
  }
}
