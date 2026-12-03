function syncSwitchVisuals(mev) {
    const stateObj = mev.state || {};
    const isOn = Boolean(stateObj.state);
    const isBlink = Boolean(stateObj.blink);

    const parts = Array.isArray(stateObj.parts) ? stateObj.parts : ["state", "blink"];
    for (const part of parts) {
        if (part in stateObj) {
            mev.element.find('input[data-part="' + part + '"]').prop("checked", Boolean(stateObj[part]));
        }
    }

    const blinkWrap = mev.element.find(".blink-switch-wrap");
    blinkWrap.toggleClass("is-blinking", isBlink);

    const lamp = mev.element.find(".indicator-lamp");
    if (lamp.length) {
        if (stateObj.color) {
            lamp.css("--lamp-color", stateObj.color);
        }
        const shouldLight = isOn || isBlink;
        lamp.toggleClass("is-on", shouldLight);
        lamp.toggleClass("blink", shouldLight && isBlink);
    }
}

metrix.onChange("switch", function(mev) {
    syncSwitchVisuals(mev);
});

metrix.onLoad("switch", function(mev) {
    syncSwitchVisuals(mev);

    mev.element.find("input").off("click change").on("change", function() {
        const part = $(this).attr("data-part");
        if (!part) return;

        const nextVal = $(this).prop("checked");
        if (nextVal) {
            mev.component.setPart(part);
        } else {
            mev.component.clearPart(part);
        }

        if (mev.state) {
            mev.state[part] = nextVal;
            syncSwitchVisuals(mev);
        }
    });
});

function updateSegment(element) {
    const raw = element.attr("data-value");
    const value = raw === undefined || raw === null || raw === "" ? "00000000" : String(raw).padEnd(8, "0");
    for (var i = 0; i < 8; i++) {
        const enabled = value.charAt(i) === "1" ? "1" : "0";
        element.find('[data-segment="' + i + '"]').attr("data-value", enabled);
    }
}

function updateSegmentText(element, text) {
    if (text === null || text === undefined) {
        text = "";
    } else if (text === "") {
        text = " ";
    }
    const oldText = element.attr("data-expected-value");
    if (oldText !== text) {
        element.attr("data-expected-value", text);
        element.prop("value", text);
    }
}

metrix.onLoad("segment", function(mev) {
    const stateList = (mev.state && Array.isArray(mev.state.state)) ? mev.state.state : [];
    const digits = mev.element.find("section.segment");

    digits.each(function() {
        const el = $(this);
        const i = parseInt(el.attr("data-digit"), 10);
        if (Number.isNaN(i)) return;

        el.find("div, span").off("click").on("click", function() {
            const digit = parseInt($(this).parent().attr("data-digit"), 10);
            const segment = parseInt($(this).attr("data-segment"), 10);
            if (!Number.isNaN(digit) && !Number.isNaN(segment)) {
                mev.component.digit(digit).toggle(segment);
            }
        });
        updateSegment(el);

        const segmentInput = mev.element.find('div.segment-text input[data-digit="' + i + '"]');
        const submitText = function() {
            const value = $(this).prop("value");
            const digit = parseInt($(this).attr("data-digit"), 10);
            const originalValue = $(this).attr("data-expected-value");
            if (value !== "" && value !== originalValue) {
                mev.component.digit(digit).write(value);
            }
        };
        segmentInput.off("blur keydown").on("blur", submitText).on("keydown", function(ev) {
            if (ev.keyCode === 13) {
                submitText.call(this);
            }
        });
        if (i < stateList.length) {
            updateSegmentText(segmentInput, stateList[i]);
        }
    });

    mev.element.find("button").off("click").on("click", function() {
        const direction = $(this).attr("data-direction");
        const digit = parseInt($(this).attr("data-digit"), 10);
        var category = mev.element.find("select.cycle-category").prop("value");
        if (category === "") {
            category = null;
        }
        if (direction === "prev") {
            mev.component.digit(digit).prev(category);
        } else if (direction === "next") {
            mev.component.digit(digit).next(category);
        } else if (direction === "wipe") {
            mev.component.digit(digit).wipe();
        } else {
            console.error("invalid direction: " + direction);
        }
    });
});

metrix.onChange("segment", function(mev) {
    const stateList = (mev.state && Array.isArray(mev.state.state)) ? mev.state.state : [];
    const segStateList = (mev.state && Array.isArray(mev.state.segment_state)) ? mev.state.segment_state : [];
    const digits = mev.element.find("section.segment");

    digits.each(function() {
        const el = $(this);
        const i = parseInt(el.attr("data-digit"), 10);
        if (Number.isNaN(i)) return;

        if (i < segStateList.length && segStateList[i] !== undefined) {
            el.attr("data-value", segStateList[i]);
        }
        updateSegment(el);

        const segInput = mev.element.find('div.segment-text input[data-digit="' + i + '"]');
        if (i < stateList.length && stateList[i] !== undefined) {
            updateSegmentText(segInput, stateList[i]);
        }
    });
});