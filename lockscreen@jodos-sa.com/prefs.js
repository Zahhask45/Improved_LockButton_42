var prefs = (function (Adw, GLib, Gio, Gtk, Gdk) {
    'use strict';

    function dedent(templ) {
        var values = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            values[_i - 1] = arguments[_i];
        }
        var strings = Array.from(typeof templ === 'string' ? [templ] : templ);
        strings[strings.length - 1] = strings[strings.length - 1].replace(/\r?\n([\t ]*)$/, '');
        var indentLengths = strings.reduce(function (arr, str) {
            var matches = str.match(/\n([\t ]+|(?!\s).)/g);
            if (matches) {
                return arr.concat(matches.map(function (match) { var _a, _b; return (_b = (_a = match.match(/[\t ]/g)) === null || _a === void 0 ? void 0 : _a.length) !== null && _b !== void 0 ? _b : 0; }));
            }
            return arr;
        }, []);
        if (indentLengths.length) {
            var pattern_1 = new RegExp("\n[\t ]{" + Math.min.apply(Math, indentLengths) + "}", 'g');
            strings = strings.map(function (str) { return str.replace(pattern_1, '\n'); });
        }
        strings[0] = strings[0].replace(/^\r?\n/, '');
        var string = strings[0];
        values.forEach(function (value, i) {
            var endentations = string.match(/(?:^|\n)( *)$/);
            var endentation = endentations ? endentations[1] : '';
            var indentedValue = value;
            if (typeof value === 'string' && value.includes('\n')) {
                indentedValue = String(value)
                    .split('\n')
                    .map(function (str, i) {
                    return i === 0 ? str : "" + endentation + str;
                })
                    .join('\n');
            }
            string += indentedValue + strings[i + 1];
        });
        return string;
    }

    // Unpack the settings
    function unpackSettings(settings) {
        return {
            extensionPosition: settings.get_enum("extension-position"),
            extensionIndex: settings.get_int("extension-index"),
        };
    }

    /* eslint-disable @typescript-eslint/no-unsafe-call */
    const { getSettings, initTranslations } = imports.misc.extensionUtils;
    const _ = imports.misc.extensionUtils.gettext;
    function fillPreferencesWindow(window) {
        // Unpack the settings
        const settings = getSettings();
        const settingsValues = unpackSettings(settings);
        // Add the page to the window
        const preferencesPage = new Adw.PreferencesPage();
        window.add(preferencesPage);

        // Add the appearance group of preferences to the page
        const appearanceGroup = new Adw.PreferencesGroup({
            title: _("Appearance"),
        });
        preferencesPage.add(appearanceGroup);
        // Prepare a string list for the next combo row
        const extensionPositionOptions = new Gtk.StringList();
        extensionPositionOptions.append(_("Left"));
        extensionPositionOptions.append(_("Center"));
        extensionPositionOptions.append(_("Right"));
        // Add a combo row for the extension position
        const extensionPositionComboRow = new Adw.ComboRow({
            title: _("Extension position"),
            subtitle: _("Position of the extension in the panel"),
            model: extensionPositionOptions,
            selected: settingsValues.extensionPosition,
        });
        // Connect the combo row with the settings
        extensionPositionComboRow.connect("notify::selected", (cr) => {
            settings.set_enum("extension-position", cr.selected);
        });
        appearanceGroup.add(extensionPositionComboRow);
        // Add an action row for the extension index
        const extensionIndexActionRow = new Adw.ActionRow({
            title: _("Extension index"),
            subtitle: _("Index of the extension in the panel"),
        });
        appearanceGroup.add(extensionIndexActionRow);
        // Add a spin button to the last action row
        const extensionIndexSpinButton = new Gtk.SpinButton({
            adjustment: new Gtk.Adjustment({
                lower: 0,
                upper: 10,
                step_increment: 1,
            }),
            numeric: true,
            margin_top: 10,
            margin_bottom: 10,
        });
        extensionIndexActionRow.add_suffix(extensionIndexSpinButton);
        extensionIndexActionRow.set_activatable_widget(extensionIndexSpinButton);
        // Connect the spin button with the settings
        settings.bind("extension-index", extensionIndexSpinButton, "value", Gio.SettingsBindFlags.DEFAULT);







        // Available System icons
        const iconTheme = Gtk.IconTheme.get_for_display(
            Gdk.Display.get_default()
        );

        // const iconList = iconTheme.get_icon_names();
        const icons = Array.from(iconTheme.get_icon_names())
        .filter(icon => icon.endsWith("-symbolic"))
        .sort();

        // FInd currently selected icon
        const currentIcon = settings.get_string("extension-icon");

        // Main icon button
        const iconButton = new Gtk.MenuButton({
            tooltip_text: _("Choose extension icon"),
            width_request: 180,
            height_request: 48,
            direction: Gtk.ArrowType.DOWN,
        });

        const currentImage = new Gtk.Image({
            icon_name: currentIcon,
            pixel_size: 32,
        });

        iconButton.set_child(currentImage);

        // Popover
        const popover = new Gtk.Popover({
            autohide: true,
        });

        popover.set_position(Gtk.PositionType.BOTTOM);

        // Search entry
        const searchEntry = new Gtk.SearchEntry({
            placeholder_text: _("Search icons..."),
            hexpand: true,
            margin_start: 12,
            margin_end: 12,
            margin_top: 12,
            margin_bottom: 8,
        });
        
        // Scrollable container
        const scrolledWindow = new Gtk.ScrolledWindow({
            hscrollbar_policy: Gtk.PolicyType.NEVER,
            vscrollbar_policy: Gtk.PolicyType.AUTOMATIC,
            width_request: 380,
            height_request: 320,
        });

        const grid = new Gtk.Grid({
            row_spacing: 8,
            column_spacing: 8,
            // margin: 12,
            column_homogeneous: true,
        });

        let selectedButton = null;

        function populateIconGrid(searchText = "") {
            // Remove existing icons
            let child = grid.get_first_child();

            while (child) {
                const next = child.get_next_sibling();
                grid.remove(child);
                child = next;
            }

            // Filter icons
            const filteredIcons = icons.filter(icon =>
                icon.toLowerCase().includes(searchText.toLowerCase())
            );

            // Populate grid
            filteredIcons.forEach((iconName, index) => {
                const button = new Gtk.ToggleButton({
                    width_request: 40,
                    height_request: 40,
                    tooltip_text: iconName,
                });

                const image = new Gtk.Image({
                    icon_name : iconName,
                    pixel_size: 28,
                });

                button.set_child(image);

                if (iconName === settings.get_string("extension-icon")) {
                    button.set_active(true);
                    button.add_css_class("suggested-action");
                    selectedButton = button;
                }

                button.connect("clicked", () => {
                    if (selectedButton && selectedButton !== button) {
                        selectedButton.set_active(false);
                        selectedButton.remove_css_class("suggested-action");
                    }

                    button.set_active(true);
                    selectedButton = button;
                    button.add_css_class("suggested-action");

                    // Save setting
                    settings.set_string("extension-icon", iconName);

                    // Update preview
                    currentImage.set_from_icon_name(iconName);

                    // Close picker
                    popover.popdown();
                });

                grid.attach(button, index % 8, Math.floor(index / 8), 1, 1);
            });

            // No results message
            if (filteredIcons.length === 0) {
                const emptyLabel = new Gtk.Label({
                    label: _("No icons found"),
                    margin_top: 20,
                    margin_bottom: 20,
                });

                grid.attach(emptyLabel, 0, 0, 8, 1);
            }

            grid.show();
            scrolledWindow.vadjustment.value = 0;
        }

        // Initial population
        populateIconGrid();

        // Search listener
        searchEntry.connect("search-changed", (entry) => {
            populateIconGrid(entry.get_text());
        });

        scrolledWindow.set_child(grid);

        // Picker layout
        const pickerBox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            spacing: 4,
        });

        pickerBox.append(searchEntry);
        pickerBox.append(scrolledWindow);
        popover.set_child(pickerBox);

        iconButton.set_popover(popover);


        // Add to the settings
        const iconRow = new Adw.ActionRow({
            title: _("Extension Icon"),
            subtitle: _("Choose the icon displayed in the panel"),
        });

        iconRow.add_suffix(iconButton);
        iconRow.set_activatable_widget(iconButton);

        appearanceGroup.add(iconRow);

    }
    // Initialize the preferences
    function init(meta) {
        // Initialize translations
        initTranslations(meta.uuid);
    }
    var prefs = { init, fillPreferencesWindow };

    return prefs;

})(imports.gi.Adw, imports.gi.GLib, imports.gi.Gio, imports.gi.Gtk, imports.gi.Gdk);
var init = prefs.init;
var fillPreferencesWindow = prefs.fillPreferencesWindow;
