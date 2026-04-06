use std::fs;
use std::path::PathBuf;
use std::process::ExitCode;
use yrs::updates::decoder::Decode;
use yrs::{Doc, GetString, ReadTxn, Transact, Update};

fn main() -> ExitCode {
    let out_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("out");
    let before_path = out_dir.join("before-from-yjs.bin");
    let diff_path = out_dir.join("diff-from-yjs.bin");
    let expected = "<p><b></b></p>";

    let before = fs::read(&before_path).unwrap_or_else(|_| {
        panic!(
            "missing {}; run `node export-from-yjs.mjs` first",
            before_path.display()
        )
    });
    let diff = fs::read(&diff_path).unwrap_or_else(|_| {
        panic!(
            "missing {}; run `node export-from-yjs.mjs` first",
            diff_path.display()
        )
    });

    // Apply the exact two updates exported by Yjs.
    let doc = Doc::new();
    for (name, update) in [("before", &before), ("diff", &diff)] {
        doc.transact_mut()
            .apply_update(
                Update::decode_v1(update)
                    .unwrap_or_else(|_| panic!("failed to decode {name} update")),
            )
            .unwrap_or_else(|_| panic!("failed to apply {name} update"));
    }

    let txn = doc.transact();
    let root = txn.get_xml_fragment("doc").expect("missing doc fragment");
    let result = root.get_string(&txn);

    // Yjs ends at "<p><b></b></p>". Yrs currently keeps the deleted "<a></a>"
    // alive when it applies the diff update.
    println!("Expected Yjs XML: {}", expected);
    println!("Observed Yrs XML: {}", result);

    if result == expected {
        println!("Mismatch not reproduced.");
        ExitCode::SUCCESS
    } else {
        println!("Mismatch reproduced: Yrs kept the old child under the same parent.");
        ExitCode::FAILURE
    }
}
