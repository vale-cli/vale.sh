# Introducing "Packages"

The v2.16.0 release of Vale includes a significant, long-awaited feature: the ability to share, sync, and extend Vale configurations across multiple teams and projects.

In order to gain a better understanding of how packages work, we're going to look at an example of the general use case.

The problem is, though, these aren't actually errors. Upon closer inspection, we see that the "errors" are all related to the use of Hugo's shortcodes.

While we could go through and write a few ignore patterns to teach Vale how to handle these snippets, wouldn't it be nice if we didn't have to do this for every new Hugo site we work on?

This is where packages come into play. All we have to do now is add `Packages = Hugo` to our `.vale.ini` file and run the `vale sync` command.

But what happened, exactly? Well, let's look at our `StylesPath`.

The extension has since been completely re-written to better support the features and ideals of Vale Server:

- **Respects your data.** It only requests the most basic of permissions.
- **Is unintrusive by design.** It doesn't interfere with the structure of websites you visit.

## Conclusion

If you have any questions or run into any problems, feel free to open an issue at the Vale repository.

A sentence that's wrapped across two lines is still one sentence, even when its
last line is short.
