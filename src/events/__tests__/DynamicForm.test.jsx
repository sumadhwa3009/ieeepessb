import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import DynamicForm from "../components/DynamicForm.jsx";
import { buildInitialValues, createCustomField } from "../lib/fields.js";
import { validateForm } from "../lib/validation.js";
import { makeEvent } from "./fixtures.js";

function Harness({ event, profile = {}, lockedKeys = new Set(["email"]), withErrors = false }) {
  const [values, setValues] = useState(() => buildInitialValues(event.registrationFields, profile));
  const errors = withErrors ? validateForm(event.registrationFields, values).errors : {};
  return <DynamicForm fields={event.registrationFields} values={values} errors={errors} lockedKeys={lockedKeys} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />;
}

describe("DynamicForm", () => {
  it("renders inputs for every field definition with labels and required markers", () => {
    render(<Harness event={makeEvent()} />);
    expect(screen.getByLabelText(/Team Name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Team Size/)).toHaveAttribute("type", "number");
    expect(screen.getByLabelText(/Experience/).tagName).toBe("SELECT");
    expect(screen.getByLabelText(/Team Name/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText(/USN/)).not.toHaveAttribute("aria-required");
  });

  it("renders every supported type from configuration alone", () => {
    const types = ["text", "textarea", "email", "phone", "number", "select", "radio", "checkbox", "date", "time", "yesno", "url"];
    const fields = types.map((t, i) => ({ ...createCustomField(t, `Q ${t}`, []), fieldId: `q_${t}`, order: i }));
    render(<Harness event={{ registrationFields: fields }} />);
    for (const t of types) {
      expect(screen.getByText(new RegExp(`Q ${t}(?![a-z])`))).toBeInTheDocument();
    }
    expect(screen.getAllByRole("radio").length).toBeGreaterThan(2);
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(1);
  });

  it("shows known profile values once, read-only, instead of asking again", () => {
    const event = makeEvent();
    render(<Harness event={event} profile={{ name: "Asha Rao", email: "asha@x.in", usn: "1BY22EE001" }} lockedKeys={new Set(["name", "email", "usn"])} />);
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Full Name/)).toBeNull();
    expect(screen.queryByLabelText(/USN/)).toBeNull();
    expect(screen.getByLabelText(/Team Name/)).toBeInTheDocument(); // custom still asked
  });

  it("accepts input and associates errors with their control", async () => {
    const user = userEvent.setup();
    render(<Harness event={makeEvent()} withErrors />);
    const input = screen.getByLabelText(/Team Name/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    const errId = input.getAttribute("aria-describedby");
    expect(document.getElementById(errId)).toHaveTextContent(/required/i);
    await user.type(input, "Volt");
    expect(screen.getByLabelText(/Team Name/)).not.toHaveAttribute("aria-invalid");
  });

  it("calls onChange for checkbox groups", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const field = { ...createCustomField("checkbox", "Topics", []), options: ["A", "B"] };
    render(<DynamicForm fields={[field]} values={{ topics: [] }} onChange={onChange} />);
    await user.click(screen.getByLabelText("B"));
    expect(onChange).toHaveBeenCalledWith("topics", ["B"]);
  });
});
