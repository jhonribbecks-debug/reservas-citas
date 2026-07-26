use std::env;
use std::fs;
use std::path::Path;
use std::process;

fn main() {
    let args: Vec<String> = env::args().collect();

    if args.len() < 2 {
        eprintln!("Usage: cargo-workspaces-init <workspace-name> [member1 member2 ...]");
        process::exit(1);
    }

    let workspace_name = &args[1];
    let members: Vec<&String> = args.iter().skip(2).collect();

    let workspace_dir = Path::new(workspace_name);

    if workspace_dir.exists() {
        eprintln!("Error: '{}' already exists", workspace_name);
        process::exit(1);
    }

    fs::create_dir(&workspace_dir).expect("Failed to create workspace directory");

    let cargo_toml = generate_workspace_manifest(workspace_name, &members);
    let manifest_path = workspace_dir.join("Cargo.toml");
    fs::write(&manifest_path, cargo_toml).expect("Failed to write workspace Cargo.toml");

    for member in &members {
        let member_path = workspace_dir.join(member);
        fs::create_dir_all(member_path.join("src")).expect("Failed to create member directory");

        let member_manifest = generate_member_manifest(workspace_name, member);
        fs::write(member_path.join("Cargo.toml"), member_manifest)
            .expect("Failed to write member Cargo.toml");

        fs::write(
            member_path.join("src/lib.rs"),
            format!("//! {} library crate\n", member),
        )
        .expect("Failed to write member lib.rs");
    }

    println!("Created workspace '{}' with {} member(s)", workspace_name, members.len());
}

fn generate_workspace_manifest(name: &str, members: &[&String]) -> String {
    let members_list: Vec<String> = members.iter().map(|m| format!("    \"{}\"", m)).collect();
    let members_str = members_list.join(",\n");

    format!(
        "[workspace]\nname = \"{}\"\nversion = \"0.1.0\"\nedition = \"2021\"\n\n[workspace.package]\nauthors = [\"Your Name <you@example.com>\"]\nlicense = \"MIT OR Apache-2.0\"\n\nmembers = [\n{}\n]\n",
        name, members_str
    )
}

fn generate_member_manifest(_workspace: &str, member: &str) -> String {
    format!(
        "[package]\nname = \"{}\"\nversion = \"0.1.0\"\nedition = \"2021\"\n\n[dependencies]\n",
        member
    )
}
