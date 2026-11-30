using System.Xml;

public class VulnerableXml {
    public void Parse(string path) {
        var settings = new XmlReaderSettings { DtdProcessing = DtdProcessing.Parse };
        using var reader = XmlReader.Create(path, settings);
    }
}
